import { start } from '/app.js';
import { byId, stats } from '/shared/ui.js';

start(['TEACHER'], ({ db, user, students }) => {
  byId('teacher').textContent = user.name;
  stats([
    ['🎓', students.length, 'students'],
    ['📚', db.subjects.length, 'subjects'],
    ['📝', db.assignments.length, 'assignments'],
    ['📅', db.attendance.length, 'attendanceRecords'],
  ]);
});
