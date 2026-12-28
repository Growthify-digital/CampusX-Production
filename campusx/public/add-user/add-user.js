import { start, bindForm } from '/app.js';
import { byId } from '/shared/ui.js';

start(['COLLEGE_ADMIN'], () => {
  const role = byId('role');
  if (new URLSearchParams(location.search).get('role') === 'teacher') role.value = 'TEACHER';
  function showFields() {
    for (const type of ['student', 'teacher']) {
      const group = byId(type + '-fields');
      group.hidden = role.value !== type.toUpperCase();
      group.querySelectorAll('input').forEach((input) => (input.disabled = group.hidden));
    }
  }
  role.onchange = showFields;
  showFields();
  byId('parentEmail').oninput = () => {
    byId('parentPassword').required = byId('confirmParentPassword').required = Boolean(
      byId('parentEmail').value,
    );
  };
  bindForm(document.querySelector('form'), 'addUser', '/users/');
});
