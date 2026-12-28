import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { PGlite } from '@electric-sql/pglite';
import { action } from '../server/actions.js';
import { begin } from '../server/auth.js';
import { handler } from '../server/http.js';
import { smsStatus } from '../server/attendance.js';
import { one, rows } from '../server/db.js';

let db;
const notices = [],
  codes = [];
const pass = { password: 'Test phrase for assertions', confirmPassword: 'Test phrase for assertions' };
const owner = 'owner@example.org';
const provider = {
  googleEnabled: true,
  otpEnabled: true,
  superEmail: owner,
  superPhone: '+12025550100',
  sendCode: async (to) => {
    codes.push(to);
    return 'verification-' + codes.length;
  },
  verifyCode: async (sid, code) => sid.startsWith('verification-') && code === '120456',
  notify: async (phone, body, attempt) => {
    notices.push({ phone, body, attempt });
    return notices.length === 2 ? { status: 'FAILED' } : { sid: 'SM' + notices.length, status: 'ACCEPTED' };
  },
};
function client(ip) {
  const cookies = {};
  const ctx = {
    db,
    ip,
    providers: provider,
    cookies,
    set(k, v) {
      cookies[k] = v;
    },
  };
  const run = (name, data = {}, key) => action(ctx, { action: name, data, key });
  async function login(email, expected) {
    await run('login', { email, ...pass });
    assert.equal((await run('state')).session, null);
    assert.equal((await run('verifyOtp', { code: '120456' })).role, expected);
  }
  return { ctx, cookies, run, login, state: async () => (await run('state')).db };
}
const refused = async (request, status) => assert.rejects(request, (e) => e.status === status);
before(async () => {
  db = await PGlite.create();
  await db.exec(await readFile(new URL('../database/schema.sql', import.meta.url), 'utf8'));
  await db.query("insert into campusx.users(name,email,role) values('Owner',$1,'SUPER_ADMIN')", [owner]);
});
after(async () => {
  await db.close();
});
test('registration, scoped accounts, OTP, attendance, courses and SMS', async (t) => {
  const root = client('root'),
    visitor = client('guest'),
    staff = client('staff'),
    teacher = client('teacher'),
    student = client('student'),
    parent = client('parent');
  const app = {
    name: 'College One',
    city: 'Pune',
    email: 'college@example.org',
    adminEmail: 'admin@example.org',
    phone: '+12025550101',
    admin: 'Admin',
    ...pass,
  };
  const learner = {
    name: 'Student',
    email: 'student@example.org',
    mobile: '+12025550102',
    phone: '+12025550103',
    consent: 'on',
    className: 'A',
    parentEmail: 'parent@example.org',
    parentPassword: pass.password,
    confirmParentPassword: pass.password,
    ...pass,
  };
  let collegeId, studentId, parentId, courseId, other;
  await t.test(
    'only one pre-provisioned owner, first-use password needs confirmation and a one-use SMS',
    async () => {
      assert.deepEqual((await visitor.state()).users, []);
      assert.equal((await visitor.state()).colleges.length, 0);
      await refused(visitor.run('approveApp'), 401);
      await refused(visitor.run('startSetup', { email: app.adminEmail }), 403);
      await refused(
        begin(visitor.ctx, 'google', { email: app.adminEmail, email_verified: true, sub: '123' }),
        403,
      );
      await root.run('startSetup', { email: owner, mobile: '+12025550155' });
      assert.deepEqual(codes, [provider.superPhone]);
      assert.equal((await root.run('state')).auth.flow.setup, true);
      assert.equal((await root.run('state')).session, null);
      await refused(
        root.run('verifyOtp', { code: '120456', password: pass.password, confirmPassword: 'different' }),
        400,
      );
      await refused(root.run('verifyOtp', { code: '111111', ...pass }), 401);
      const token = root.cookies.cx_flow;
      assert.equal((await root.run('verifyOtp', { code: '120456', ...pass })).role, 'SUPER_ADMIN');
      visitor.cookies.cx_flow = token;
      await refused(visitor.run('verifyOtp', { code: '120456', ...pass }), 401);
      await refused(visitor.run('startSetup', { email: owner }), 403);
      const hash = await one(db, 'select password_hash from campusx.users');
      assert.ok(hash.password_hash.startsWith('scrypt-v1$'));
      assert.equal((await root.state()).users.length, 1);
    },
  );
  await t.test('college only activates after approval, public and private projections', async () => {
    await refused(visitor.run('applyCollege', { ...app, confirmPassword: 'no' }), 400);
    await visitor.run('applyCollege', app);
    let state = await root.state();
    assert.equal(state.applications[0].status, 'PENDING');
    assert.equal((await visitor.state()).applications.length, 0);
    assert.equal(JSON.stringify(state).includes('scrypt-v1'), false);
    await refused(staff.run('login', { email: app.adminEmail, ...pass }), 401);
    await root.run('approveApp', {}, state.applications[0].id);
    await refused(root.run('approveApp', {}, state.applications[0].id), 409);
    collegeId = (await visitor.state()).colleges[0].id;
    await staff.login(app.adminEmail, 'COLLEGE_ADMIN');
    assert.equal(codes.at(-1), app.phone);
    await refused(staff.run('approveApp', {}, state.applications[0].id), 403);
    await refused(staff.run('addUser', { role: 'SUPER_ADMIN' }), 400);
    await visitor.run('applyCollege', {
      ...app,
      email: 'two@example.org',
      adminEmail: 'two.admin@example.org',
    });
    await root.run('rejectApp', {}, (await root.state()).applications[1].id);
    assert.equal((await visitor.state()).colleges.length, 1);
    assert.equal(
      (await rows(db, 'select * from campusx.applications where password_hash is not null')).length,
      0,
    );
  });
  await t.test('student and parent approval, tenant separation and verified Google identity', async () => {
    const registration = await visitor.run('registerStudent', { ...learner, collegeId, role: 'SUPER_ADMIN' });
    assert.ok(registration.registered.roll.endsWith('0001'));
    await refused(student.run('login', { email: learner.email, ...pass }), 401);
    let view = await staff.state();
    studentId = view.users.find((x) => x.role === 'STUDENT').id;
    parentId = view.users.find((x) => x.role === 'PARENT').id;
    await refused(staff.run('toggleUser', {}, parentId), 400);
    await staff.run('toggleUser', {}, studentId);
    await staff.run('toggleUser', {}, parentId);
    await student.login(learner.email, 'STUDENT');
    await parent.login(learner.parentEmail, 'PARENT');
    await staff.run('addUser', {
      role: 'TEACHER',
      email: 'teach@example.org',
      mobile: '+12025550104',
      name: 'Teacher',
      ...pass,
    });
    const claims = { email: 'teach@example.org', sub: 'verified-google-id', email_verified: true };
    await refused(begin(teacher.ctx, 'google', { ...claims, email_verified: false }), 403);
    await begin(teacher.ctx, 'google', claims);
    await refused(teacher.run('addMarks', {}), 401);
    assert.equal((await teacher.run('verifyOtp', { code: '120456' })).role, 'TEACHER');
    await refused(begin(visitor.ctx, 'google', { ...claims, sub: 'unrelated' }), 403);
    await refused(begin(visitor.ctx, 'google', claims), 429);
    await staff.run('addUser', {
      ...learner,
      email: 'other@example.org',
      mobile: '+12025550105',
      parentEmail: '',
      parentPassword: '',
      confirmParentPassword: '',
      role: 'STUDENT',
    });
    other = (await staff.state()).users.find((x) => x.email === 'other@example.org');
    assert.equal((await parent.state()).users.length, 2);
    assert.equal((await student.state()).users.length, 1);
    assert.equal((await teacher.state()).users.length, 3);
    await staff.run('addSubject', { name: 'Maths', code: 'MA' });
    courseId = (await teacher.state()).subjects[0].id;
    const second = await one(
      db,
      "insert into campusx.colleges(name,code,city,official_email) values ('Other','O','Pune','another@example.org') returning id",
    );
    const foreign = await one(
      db,
      "insert into campusx.subjects(college_id,code,name) values($1,'CS','CS') returning id",
      second.id,
    );
    await refused(
      teacher.run('addMarks', { subjectId: foreign.id, studentId, score: 1, max: 2, exam: 'Unit' }),
      400,
    );
    assert.equal((await staff.state()).subjects.length, 1);
    await refused(staff.run('addUser', { ...learner, role: 'STUDENT', consent: '' }), 400);
  });
  await t.test(
    'attendance, one alert per absence, signed-provider status transitions and retry',
    async () => {
      const data = {
        subjectId: courseId,
        date: '2025-03-01',
        className: 'A',
        ['status_' + studentId]: 'ABSENT',
        ['status_' + other.id]: 'PRESENT',
      };
      await refused(parent.run('saveAttendance', data), 403);
      await teacher.run('saveAttendance', data);
      await teacher.run('saveAttendance', data);
      assert.equal(notices.length, 1);
      assert.equal(notices[0].phone, learner.phone);
      assert.match(notices[0].body, /Maths/);
      assert.equal((await parent.state()).attendance.length, 1);
      assert.equal((await staff.state()).attendance.length, 2);
      const callback = { MessageSid: 'SM1', MessageStatus: 'delivered' };
      await smsStatus(db, notices[0].attempt, callback);
      await smsStatus(db, notices[0].attempt, { ...callback, MessageStatus: 'sent' });
      assert.equal((await root.state()).sms[0].status, 'DELIVERED');
      await teacher.run('saveAttendance', { ...data, date: '2025-03-02' });
      const failed = (await root.state()).sms[0];
      assert.equal(failed.status, 'FAILED');
      await root.run('retrySms', {}, failed.id);
      await root.run('retrySms', {}, failed.id);
      assert.equal(notices.length, 3);
      assert.equal((await root.state()).sms[0].status, 'ACCEPTED');
    },
  );
  await t.test(
    'assessments and assignment submissions are private, sessions revoked on suspension',
    async () => {
      await staff.run('addNotice', { title: 'Exam', body: 'Tuesday' });
      for (const sid of [other.id, studentId])
        await teacher.run('addMarks', {
          studentId: sid,
          subjectId: courseId,
          exam: 'Term',
          score: '20',
          max: '25',
        });
      await teacher.run('addAssignment', {
        title: 'Practice',
        description: 'Complete it',
        due: '2030-01-01',
        subjectId: courseId,
      });
      const assignment = (await student.state()).assignments[0];
      await student.run('submitAssignment', { file: 'homework.pdf' }, assignment.id);
      await refused(parent.run('submitAssignment', { file: 'no.pdf' }, assignment.id), 403);
      const child = await parent.state();
      assert.equal(child.notices.length, 1);
      assert.equal(child.marks.length, 1);
      assert.equal(child.assignments[0].submissions[0].file, 'homework.pdf');
      await staff.run('toggleUser', {}, studentId);
      assert.equal((await student.run('state')).session, null);
      assert.equal((await parent.run('state')).session, null);
      await root.run('logout');
      assert.equal((await root.run('state')).session, null);
    },
  );
});
test('HTTP origin, cookies, OAuth state, webhook protection and OTP attempt limit', async () => {
  delete process.env.VERCEL_ENV;
  delete process.env.VERCEL;
  const providers = {
    ...provider,
    authorizationUrl: (state) => 'https://accounts.google.com/?state=' + state,
    validCallback: () => false,
  };
  const server = createServer((req, res) => handler(req.url.split('/')[2], { db, providers })(req, res));
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  const origin = 'http://localhost:' + port;
  process.env.APP_ORIGIN = origin;
  const post = (content, extra = {}) =>
    fetch(origin + '/api/campus/', {
      method: 'POST',
      headers: { origin, 'Content-Type': 'application/json', ...extra },
      body: JSON.stringify(content),
    });
  try {
    assert.equal((await post({ action: 'state' }, { origin: 'https://example.org' })).status, 403);
    const first = await fetch(origin + '/api/google/', { redirect: 'manual' });
    assert.equal(first.status, 303);
    assert.match(first.headers.get('set-cookie'), /HttpOnly; SameSite=Lax/);
    const invalid = await fetch(origin + '/api/google/?code=unused&state=mismatch', { redirect: 'manual' });
    assert.equal(invalid.headers.get('location'), '/login/?error=google');
    const callback = await fetch(origin + '/api/sms-status/', {
      method: 'POST',
      body: new URLSearchParams({ MessageStatus: 'sent' }),
    });
    assert.equal(callback.status, 403);
    const request = await post({ action: 'login', data: { email: 'other@example.org', ...pass } });
    assert.equal(request.status, 200);
    const cookie = request.headers.get('set-cookie').split(';')[0];
    assert.ok(cookie.startsWith('cx_flow='));
    for (let i = 0; i < 5; i++)
      assert.equal((await post({ action: 'verifyOtp', data: { code: '666666' } }, { cookie })).status, 401);
    assert.equal((await post({ action: 'verifyOtp', data: { code: '120456' } }, { cookie })).status, 401);
  } finally {
    server.close();
  }
});
test('public directory grants anonymous access only to approved college metadata', async () => {
  await db.exec(
    'create role anon;create role authenticated;' +
      (await readFile(new URL('../database/directory.sql', import.meta.url), 'utf8')),
  );
  await db.exec("update campusx.colleges set status='SUSPENDED' where code='O'; set role anon;");
  assert.equal((await rows(db, 'select * from public.campusx_directory')).length, 1);
  await assert.rejects(db.query('select official_email from campusx.colleges'), { code: '42501' });
  await assert.rejects(db.query('select * from campusx.users'), { code: '42501' });
  await db.exec('reset role');
});
