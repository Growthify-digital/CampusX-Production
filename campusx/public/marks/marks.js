import { start } from '/app.js';
import { byId, esc, table } from '/shared/ui.js';
import { t } from '/shared/language.js';

start(['STUDENT', 'PARENT'], ({ db, user, child, subjectName }) => {
  const student = user.role === 'STUDENT' ? user : child;
  if (!student) {
    document.querySelector('main').textContent = t('noLinkedChild');
    return;
  }
  if (child) {
    byId('title').textContent = t('childMarks');
    byId('description').textContent = `${child.name} (${child.roll || '—'}) · ${t('readOnly')}`;
  }
  const own = db.marks.filter((m) => m.studentId === student.id);
  table(
    ['Subject', 'Exam', t('marks'), 'Percentage'],
    own.map((m) => [
      esc(subjectName(m.subjectId)),
      esc(m.exam),
      `${m.score}/${m.max}`,
      Math.round((m.score / m.max) * 100) + '%',
    ])
  );
});
