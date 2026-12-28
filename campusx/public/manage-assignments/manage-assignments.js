import { start } from '/app.js';
import { byId } from '/shared/ui.js';

start(['COLLEGE_ADMIN', 'TEACHER'], ({ user, db, studentName }) => {
  byId('create').hidden = user.role !== 'TEACHER';
  const container = byId('coursework');
  if (!db.assignments.length) container.textContent = 'No assignments yet.';
  for (const assignment of db.assignments) {
    const item = byId('assignment').content.cloneNode(true);
    item.querySelector('.title').textContent = assignment.title;
    item.querySelector('.badge').textContent = assignment.submissions.length + ' submissions';
    item.querySelector('.card-description').textContent = assignment.description + ' · Due ' + assignment.due;
    for (const submission of assignment.submissions) {
      const row = document.createElement('div');
      row.className = 'listrow small';
      row.textContent = `${studentName(submission.studentId)} · ${submission.file} (${submission.date})`;
      item.querySelector('.submissions').append(row);
    }
    container.append(item);
  }
});
