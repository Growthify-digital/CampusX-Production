import { start } from '/app.js';
import { byId, stats, studentSummary, showNotices } from '/shared/ui.js';
import { t } from '/shared/language.js';

start(['PARENT'], ({ db, child, collegeName }) => {
  if (!child) {
    document.querySelector('main').textContent = t('noLinkedChild');
    return;
  }
  byId('child').textContent = child.name;
  byId('college').textContent = collegeName;
  byId('roll').textContent = child.roll || '—';
  byId('class').textContent = child.className || '—';
  const { attendance, average } = studentSummary(db, child);
  stats([
    ['📅', attendance, 'attendance'],
    ['🏆', average, 'averageMarks'],
    ['📚', db.subjects.length, 'subjects'],
    ['📝', db.assignments.length, 'assignments'],
  ]);
  showNotices(db.notices.slice(-3));
});
