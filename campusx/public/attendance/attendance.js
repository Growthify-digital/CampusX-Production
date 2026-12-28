import { start } from '/app.js';
import { byId, stats, table, badge, esc } from '/shared/ui.js';
import { t } from '/shared/language.js';

start(['STUDENT', 'PARENT'], ({ db, user, child, subjectName }) => {
  const student = user.role === 'STUDENT' ? user : child;
  if (!student) {
    document.querySelector('main').textContent = t('noLinkedChild');
    return;
  }
  if (child) {
    byId('title').textContent = t('childAttendance');
    byId('description').textContent = `${child.name} (${child.roll || '—'}) · ${t('readOnly')}`;
  }
  const records = db.attendance.filter((a) => a.studentId === student.id);
  const present = records.filter((a) => a.status === 'PRESENT').length;
  const absent = records.filter((a) => a.status === 'ABSENT').length;
  const percent = records.length ? Math.round((present / records.length) * 100) : 0;
  stats([
    ['📅', records.length ? percent + '%' : '—', 'attendance'],
    ['✓', present, 'present'],
    ['×', absent, 'absent'],
  ]);
  byId('progress-card').hidden = !records.length;
  byId('progress').value = percent;
  byId('percentage').textContent = percent + '%';
  table(
    ['Date', 'Subject', t('status')],
    records.map((a) => [
      esc(a.date),
      esc(subjectName(a.subjectId)),
      badge(a.status, a.status === 'PRESENT' ? 'green' : 'red'),
    ])
  );
});
