import { start } from '/app.js';
import { byId, stats, showNotices } from '/shared/ui.js';

start(['COLLEGE_ADMIN'], ({ db, students, teachers, collegeName }) => {
  byId('college').textContent = collegeName;
  stats([
    ['🎓', students.length, 'students'],
    ['👩‍🏫', teachers.length, 'teachers'],
    ['📚', db.subjects.length, 'subjects'],
    ['📅', db.attendance.length, 'attendanceRecords'],
  ]);
  showNotices(db.notices.slice(-3));
});
