import { start, bindForm } from '/app.js';
import { byId } from '/shared/ui.js';
import { t } from '/shared/language.js';

start(['STUDENT', 'PARENT'], ({ db, user, child, subjectName }) => {
  const student = user.role === 'STUDENT' ? user : child;
  if (!student) {
    document.querySelector('main').textContent = t('noLinkedChild');
    return;
  }
  if (child) {
    byId('title').textContent = t('childAssignments');
    byId('description').textContent = `${child.name} (${child.roll || '—'}) · ${t('readOnly')}`;
  }
  const container = byId('coursework');
  if (!db.assignments.length) container.textContent = 'No assignments available.';
  for (const assignment of db.assignments) {
    const submission = assignment.submissions.find((s) => s.studentId === student.id);
    const item = byId('assignment').content.cloneNode(true);
    item.querySelector('.subject').textContent = subjectName(assignment.subjectId);
    item.querySelector('.status').classList.add(submission ? 'green' : 'amber');
    item.querySelector('.status').textContent = t(submission ? 'submitted' : 'pending');
    item.querySelector('.assignment-title').textContent = assignment.title;
    item.querySelector('.instructions').textContent = assignment.description;
    item.querySelector('.due').textContent = assignment.due;
    if (submission) {
      const receipt = item.querySelector('.submission');
      receipt.hidden = false;
      receipt.textContent = `${submission.file} · ${submission.date}`;
    } else if (user.role === 'STUDENT') {
      const form = item.querySelector('form');
      form.hidden = false;
      bindForm(form, 'submitAssignment', null, assignment.id);
    }
    container.append(item);
  }
});
