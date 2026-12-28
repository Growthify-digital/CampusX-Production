import { rows } from './db.js';
import { pending } from './auth.js';
import { directory } from './directory.js';

export async function state(ctx, user) {
  const { db, providers } = ctx;
  const view = {
    users: [],
    colleges: [],
    applications: [],
    subjects: [],
    notices: [],
    assignments: [],
    attendance: [],
    marks: [],
    sms: [],
  };
  const result = {
    db: view,
    session: user ? { id: user.id } : null,
    auth: { google: providers.googleEnabled, otp: providers.otpEnabled, configured: !!db },
  };
  if (!user) {
    view.colleges = db
      ? await rows(
          db,
          "select id,name,city,status from campusx.colleges where status='APPROVED' order by name",
        )
      : await directory();
    if (db) result.auth.flow = await pending(ctx);
    return result;
  }
  const profiles = `id,name,email,role,status,college_id as "collegeId",roll,class_name as "className",
    linked_student_id as "linkedStudentId",employee_id as "employeeId"`;
  if (user.role === 'SUPER_ADMIN') {
    view.colleges = await rows(db, 'select id,name,code,city,status from campusx.colleges order by name');
    view.users = await rows(db, 'select ' + profiles + ' from campusx.users order by created_at');
    view.applications = await rows(
      db,
      'select id,name,city,email,phone,admin,admin_email as "adminEmail",status from campusx.applications order by created_at',
    );
    view.sms = await rows(
      db,
      `select id,student_name as "studentName",phone,message,
      case when status='SENDING' and updated_at<now()-interval '2 minutes' then 'UNKNOWN' else status end status,
      attempts from campusx.sms order by created_at desc limit 500`,
    );
    return result;
  }
  const c = user.college_id;
  const child = user.role === 'PARENT' ? user.linked_student_id : user.role === 'STUDENT' ? user.id : null;
  view.colleges = await rows(db, 'select id,name,city,code,status from campusx.colleges where id=$1', c);
  if (user.role === 'COLLEGE_ADMIN') {
    view.users = await rows(
      db,
      'select ' +
        profiles +
        ',mobile,parent_phone as "parentPhone" from campusx.users where college_id=$1 order by created_at',
      c,
    );
  } else if (child) {
    view.users = await rows(
      db,
      'select ' + profiles + ' from campusx.users where college_id=$1 and id in ($2,$3)',
      c,
      user.id,
      child,
    );
  } else {
    view.users = await rows(
      db,
      `select id,name,role,status,college_id as "collegeId",class_name as "className",
      roll,case when id=$2 then email end email from campusx.users where college_id=$1 and
      (id=$2 or (role='STUDENT' and status='ACTIVE')) order by name`,
      c,
      user.id,
    );
  }
  view.subjects = await rows(
    db,
    'select id,name,code from campusx.subjects where college_id=$1 order by name',
    c,
  );
  view.notices = await rows(
    db,
    `select id,title,body,(created_at at time zone 'Asia/Kolkata')::date::text as date
    from campusx.notices where college_id=$1 order by created_at`,
    c,
  );
  const scope = ' where college_id=$1 and ($2::uuid is null or student_id=$2)';
  const ids = 'student_id as "studentId",subject_id as "subjectId"';
  view.attendance = await rows(
    db,
    'select ' + ids + ',date::text,status from campusx.attendance' + scope + ' order by date',
    c,
    child,
  );
  view.marks = await rows(
    db,
    'select ' + ids + ',score,max,exam from campusx.marks' + scope + ' order by created_at',
    c,
    child,
  );
  view.assignments = await rows(
    db,
    `select id,subject_id as "subjectId",teacher_id as "teacherId",title,description,due::text
    from campusx.assignments where college_id=$1 order by created_at`,
    c,
  );
  const submitted = await rows(
    db,
    `select student_id as "studentId",assignment_id,file,(created_at at time zone 'Asia/Kolkata')::date::text as date from campusx.submissions` +
      scope,
    c,
    child,
  );
  const lookup = new Map(view.assignments.map((a) => [a.id, (a.submissions = [])]));
  for (const { assignment_id, ...entry } of submitted) lookup.get(assignment_id)?.push(entry);
  return result;
}
