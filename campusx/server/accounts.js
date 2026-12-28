import { one } from './db.js';
import { field, email, phone, id, check, hashPassword } from './validation.js';
import { randomBytes } from 'node:crypto';
import { limit } from './auth.js';

export async function applyCollege({ db, ip }, data) {
  await limit(db, 'apply:' + ip, 8, 3600);
  const { name, city, admin } = data;
  const values = [
    field(name, 'college name'),
    email(data.email),
    field(city, 'city'),
    field(admin, 'admin name'),
    email(data.adminEmail),
    phone(data.phone),
  ];
  const password = await hashPassword(data.password, data.confirmPassword);
  await db.query(
    `insert into campusx.applications(name,email,city,admin,admin_email,phone,password_hash)
    values($1,$2,$3,$4,$5,$6,$7)`,
    [...values, password],
  );
  return { message: 'Application submitted for review.' };
}
export async function review({ db }, key, approved) {
  return db.transaction(async (tx) => {
    const a = await one(
      tx,
      "select * from campusx.applications where id=$1 and status='PENDING' for update",
      id(key),
    );
    check(a, 'Application already reviewed or unavailable.', 409);
    if (approved) {
      const code = 'CX-' + randomBytes(4).toString('hex').toUpperCase();
      const college = await one(
        tx,
        `insert into campusx.colleges (name,city,code,official_email)
        values($1,$2,$3,$4) returning id`,
        a.name,
        a.city,
        code,
        a.email,
      );
      await tx.query(
        `insert into campusx.users(college_id,role,name,email,mobile,password_hash)
        values($1,'COLLEGE_ADMIN',$2,$3,$4,$5)`,
        [college.id, a.admin, a.admin_email, a.phone, a.password_hash],
      );
    }
    await tx.query(
      `update campusx.applications set status=$2,reviewed_at=now(),password_hash=null where id=$1`,
      [key, approved ? 'APPROVED' : 'REJECTED'],
    );
    return { message: approved ? 'College and administrator activated.' : 'Application rejected.' };
  });
}
export async function createAccount({ db, ip }, data, admin) {
  if (!admin) await limit(db, 'registration:' + ip, 12, 3600);
  const role = admin ? data.role : 'STUDENT';
  check(['STUDENT', 'TEACHER'].includes(role), 'Choose student or teacher.');
  const collegeId = id(admin?.college_id ?? data.collegeId);
  const status = admin ? 'ACTIVE' : 'PENDING';
  const name = field(data.name, 'name', 80);
  const address = email(data.email);
  const mobile = phone(data.mobile);
  const student = role === 'STUDENT';
  const parent = student ? phone(data.phone) : null;
  const className = student ? field(data.className, 'class', 80) : null;
  if (student) {
    check(data.consent === 'on', 'Confirm parent permission for absence alerts.');
    check(mobile !== parent, 'Provide a separate parent mobile.');
  }
  const parentEmail = student && data.parentEmail ? email(data.parentEmail) : null;
  if (student && !parentEmail)
    check(!data.parentPassword && !data.confirmParentPassword, 'Enter the parent email as well.');
  const employee = !student && data.code ? field(data.code, 'employee ID', 50) : null;
  const password = await hashPassword(data.password, data.confirmPassword);
  const parentHash = parentEmail ? await hashPassword(data.parentPassword, data.confirmParentPassword) : null;
  return db.transaction(async (tx) => {
    const college = await one(
      tx,
      "select code,next_roll from campusx.colleges where id=$1 and status='APPROVED' for update",
      collegeId,
    );
    check(college, 'Choose an approved college.');
    const roll = student ? college.code + '-' + String(college.next_roll).padStart(4, '0') : null;
    if (student) await tx.query('update campusx.colleges set next_roll=next_roll+1 where id=$1', [collegeId]);
    const user = await one(
      tx,
      `insert into campusx.users(college_id,role,name,email,mobile,password_hash,status,
      class_name,roll,parent_phone,consent_at,employee_id)
      values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,case when $2='STUDENT' then now() end,$11) returning id`,
      collegeId,
      role,
      name,
      address,
      mobile,
      password,
      status,
      className,
      roll,
      parent,
      employee,
    );
    if (parentEmail) {
      await tx.query(
        `insert into campusx.users(college_id,role,name,email,mobile,password_hash,status,linked_student_id)
        values($1,'PARENT',$2,$3,$4,$5,$6,$7)`,
        [collegeId, 'Parent of ' + name, parentEmail, parent, parentHash, status, user.id],
      );
    }
    return admin
      ? { message: 'Account created.' }
      : { registered: { name, email: address, className, roll, parentEmailCreated: parentEmail } };
  });
}
export async function toggle({ db }, admin, key) {
  return db.transaction(async (tx) => {
    const user = await one(
      tx,
      `select id,role,status,college_id,linked_student_id from campusx.users where id=$1 for update`,
      id(key),
    );
    check(
      user &&
        user.role !== 'SUPER_ADMIN' &&
        (admin.role === 'SUPER_ADMIN' ||
          (user.college_id === admin.college_id && user.role !== 'COLLEGE_ADMIN')),
      'Account unavailable.',
      403,
    );
    const next = user.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    if (user.role === 'PARENT' && next === 'ACTIVE') {
      check(
        await one(tx, "select id from campusx.users where id=$1 and status='ACTIVE'", user.linked_student_id),
        'Activate the student first.',
      );
    }
    await tx.query('update campusx.users set status=$2 where id=$1', [key, next]);
    if (next === 'SUSPENDED') {
      const people = 'select id from campusx.users where id=$1 or linked_student_id=$1';
      await tx.query('delete from campusx.sessions where user_id in (' + people + ')', [key]);
      await tx.query('delete from campusx.challenges where user_id in (' + people + ')', [key]);
    }
    return { message: next === 'ACTIVE' ? 'Account activated.' : 'Account suspended.' };
  });
}
