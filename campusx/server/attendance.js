import { one, rows } from './db.js';
import { check, id, day } from './validation.js';
import { subject } from './academic.js';

// PostgreSQL owns the queue. Never hold a transaction open during a provider request.
async function deliver({ db, providers }, smsId, retry = false) {
  const item = await one(
    db,
    `update campusx.sms s set status='SENDING', attempts=s.attempts+1,
    attempt_id=gen_random_uuid(),provider_sid=null,updated_at=now()
    from campusx.attendance a join campusx.users u on u.id=a.student_id
    where s.id=$1 and s.attendance_id=a.id and a.status='ABSENT' and u.status='ACTIVE'
    and u.consent_at is not null and u.parent_phone=s.phone and s.attempts<3
    and (s.status='PENDING' or ($2 and s.status='FAILED')) returning s.*`,
    smsId,
    retry,
  );
  if (!item) return false;
  const outcome = await providers.notify(item.phone, item.message, item.attempt_id);
  // A webhook may have arrived before Twilio returned to this request.
  await db.query(
    `update campusx.sms set status=$2,provider_sid=$3,updated_at=now()
    where attempt_id=$1 and status='SENDING'`,
    [item.attempt_id, outcome.status, outcome.sid ?? null],
  );
  return outcome.status === 'ACCEPTED';
}
export async function retrySms(ctx, key) {
  const accepted = await deliver(ctx, id(key), true);
  return {
    message: accepted ? 'SMS accepted by provider.' : 'Check SMS status and attendance before retrying.',
  };
}
export async function smsStatus(db, attempt, data) {
  const status = new Map([
    ['sent', 'SENT'],
    ['delivered', 'DELIVERED'],
    ['undelivered', 'FAILED'],
    ['failed', 'FAILED'],
    ['canceled', 'FAILED'],
  ]).get(data.MessageStatus);
  if (!status || !data.MessageSid) return;
  await db.query(
    `update campusx.sms set status=$2,provider_sid=$3,updated_at=now()
    where attempt_id=$1 and (provider_sid is null or provider_sid=$3) and status in ('SENDING','UNKNOWN','ACCEPTED','SENT')`,
    [id(attempt), status, data.MessageSid],
  );
}
export async function attendance(ctx, user, data) {
  const date = day(data.date);
  check(
    date <= new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata' }).format(new Date()),
    'Attendance cannot be saved for a future date.',
  );
  const course = await subject(ctx.db, user, data.subjectId);
  const records = Object.entries(data)
    .filter(([k]) => k.startsWith('status_'))
    .map(([k, status]) => {
      check(['PRESENT', 'ABSENT', 'LATE', 'EXCUSED'].includes(status), 'Invalid attendance status.');
      return { student: id(k.slice(7)), status };
    });
  check(records.length > 0 && records.length <= 1000, 'Choose a class with up to 1,000 students.');
  const alerts = await ctx.db.transaction(async (tx) => {
    const saved = await rows(
      tx,
      `with incoming as (
        select * from jsonb_to_recordset($1::jsonb) as t(student uuid,status text)
      )
      insert into campusx.attendance(college_id,student_id,subject_id,teacher_id,date,status)
      select u.college_id,u.id,$3,$4,$5,i.status from incoming i join campusx.users u on u.id=i.student
      where u.college_id=$2 and u.role='STUDENT' and u.status='ACTIVE' and ($6='' or u.class_name=$6)
      order by u.id
      on conflict(college_id,student_id,subject_id,date) do update set status=excluded.status,teacher_id=excluded.teacher_id
      returning id,status`,
      JSON.stringify(records),
      user.college_id,
      course.id,
      user.id,
      date,
      data.className || '',
    );
    check(saved.length === records.length, 'The roster changed. Reload attendance.');
    const list = JSON.stringify(saved.map((r) => r.id));
    await tx.query(
      `update campusx.sms s set status='CANCELLED',updated_at=now()
      from campusx.attendance a where s.attendance_id=a.id and a.status<>'ABSENT' and s.status in ('PENDING','FAILED')
      and a.id in (select jsonb_array_elements_text($1::jsonb)::uuid)`,
      [list],
    );
    return rows(
      tx,
      `insert into campusx.sms(attendance_id,phone,student_name,message)
      select a.id,u.parent_phone,u.name,'CampusX: '||u.name||' was marked absent for '||$2::text||' on '||a.date::text||'. Please contact the college if this is incorrect.'
      from campusx.attendance a join campusx.users u on u.id=a.student_id
      where a.id in (select jsonb_array_elements_text($1::jsonb)::uuid) and a.status='ABSENT' and u.consent_at is not null
      on conflict(attendance_id) do update set status='PENDING',updated_at=now()
        where campusx.sms.status='CANCELLED' and campusx.sms.attempts=0
      returning id`,
      list,
      course.name,
    );
  });
  if (!alerts.length) return { message: 'Attendance saved.' };
  const queue = [...alerts];
  const deadline = Date.now() + 40000;
  let accepted = 0;
  async function worker() {
    while (queue.length && Date.now() < deadline) {
      const item = queue.shift();
      if (await deliver(ctx, item.id).catch(() => false)) accepted++;
    }
  }
  await Promise.all(Array.from({ length: Math.min(queue.length, 5) }, worker));
  return {
    message:
      'Attendance saved. ' +
      accepted +
      ' of ' +
      alerts.length +
      ' new SMS accepted.' +
      (accepted < alerts.length ? ' Ask Super Admin to review SMS logs.' : ''),
  };
}
