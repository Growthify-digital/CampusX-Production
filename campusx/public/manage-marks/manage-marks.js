import { start } from '/app.js';
import { byId, esc, table } from '/shared/ui.js';
import { t } from '/shared/language.js';

start(['COLLEGE_ADMIN', 'TEACHER'], ({ db, user, subjectName, studentName }) => {
  byId('create').hidden = user.role !== 'TEACHER';
  table(
    ['Student', 'Subject', 'Exam', t('marks')],
    db.marks.map((m) => [
      esc(studentName(m.studentId)),
      esc(subjectName(m.subjectId)),
      esc(m.exam),
      `${m.score}/${m.max}`,
    ])
  );
});
