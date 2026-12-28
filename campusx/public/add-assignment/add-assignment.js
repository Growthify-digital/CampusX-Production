import { start, bindForm } from '/app.js';
import { options } from '/shared/ui.js';

start(['TEACHER'], ({ db }) => {
  options('subjectId', db.subjects);
  bindForm(document.querySelector('form'), 'addAssignment', '/manage-assignments/');
});
