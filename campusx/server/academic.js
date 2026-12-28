import { one } from './db.js';
import { id, field, day, check } from './validation.js';

export async function subject(db, user, input) {
  const row = await one(
    db,
    'select id,name from campusx.subjects where college_id=$1 and id=$2',
    user.college_id,
    id(input),
  );
  check(row, 'Choose a subject from this college.');
  return row;
}

export async function academics({ db }, user, action, data, key) {
  const c = user.college_id;
  if (action === 'addSubject') {
    await db.query('insert into campusx.subjects(college_id,name,code) values($1,$2,$3)', [
      c,
      field(data.name, 'subject name', 80),
      field(data.code, 'subject code', 30).toUpperCase(),
    ]);
  } else if (action === 'addNotice') {
    await db.query('insert into campusx.notices(college_id,title,body) values($1,$2,$3)', [
      c,
      field(data.title, 'title'),
      field(data.body, 'message', 5000),
    ]);
  } else if (action === 'submitAssignment') {
    const row = await one(
      db,
      `insert into campusx.submissions(college_id,assignment_id,student_id,file)
       select college_id,id,$3,$4 from campusx.assignments where college_id=$1 and id=$2 returning assignment_id`,
      c,
      id(key),
      user.id,
      field(data.file, 'file name or link', 1500),
    );
    check(row, 'Assignment unavailable.');
  } else {
    const course = await subject(db, user, data.subjectId);
    if (action === 'addAssignment') {
      await db.query(
        `insert into campusx.assignments(college_id,teacher_id,subject_id,title,description,due)
        values ($1,$2,$3,$4,$5,$6)`,
        [
          c,
          user.id,
          course.id,
          field(data.title, 'title'),
          field(data.description, 'instructions', 5000),
          day(data.due),
        ],
      );
    } else if (action === 'addMarks') {
      const score = Number(data.score),
        max = Number(data.max);
      check(
        /^\d+$/.test(String(data.score)) &&
          /^\d+$/.test(String(data.max)) &&
          score <= max &&
          max > 0 &&
          max <= 100000,
        'Check the marks and maximum score.',
      );
      const row = await one(
        db,
        `insert into campusx.marks(college_id,student_id,teacher_id,subject_id,exam,score,max)
        select college_id,id,$3,$4,$5,$6,$7 from campusx.users where college_id=$1 and id=$2 and role='STUDENT' and status='ACTIVE' returning id`,
        c,
        id(data.studentId),
        user.id,
        course.id,
        field(data.exam, 'exam name'),
        score,
        max,
      );
      check(row, 'Choose an active student from this college.');
    }
  }
  return { message: 'Saved.' };
}
