import { start } from '/app.js';
import { byId, stats, studentSummary, showNotices } from '/shared/ui.js';

start(['STUDENT'], ({ db, user, collegeName }) => {
  byId('student').textContent = user.name.split(' ')[0];
  byId('college').textContent = collegeName;
  byId('roll').textContent = user.roll || '—';
  const { attendance, average } = studentSummary(db, user);
  stats([
    ['📅', attendance, 'attendance'],
    ['📚', db.subjects.length, 'subjects'],
    ['📝', db.assignments.length, 'assignments'],
    ['🏆', average, 'averageMarks'],
  ]);
  showNotices(db.notices.slice(-3));
});
