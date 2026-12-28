import { start, bindForm } from '/app.js';

start(['COLLEGE_ADMIN'], () => {
  bindForm(document.querySelector('form'), 'addSubject', '/subjects/');
});
