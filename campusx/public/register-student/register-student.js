import { start, bindForm } from '/app.js';
import { byId, options } from '/shared/ui.js';

start(null, ({ db, auth }) => {
  const colleges = db.colleges.filter((c) => c.status === 'APPROVED');
  options('collegeId', colleges, (c) => `${c.name} (${c.city})`);
  byId('no-colleges').hidden = colleges.length > 0;
  const form = document.querySelector('form');
  form.querySelector('[type=submit]').disabled = !colleges.length || !auth.configured;
  if (!auth.configured) {
    byId('no-colleges').hidden = false;
    byId('no-colleges').textContent = 'Registration will open once the database connection is configured.';
  }
  form.elements.parentEmail.oninput = () => {
    form.elements.parentPassword.required = form.elements.confirmParentPassword.required = Boolean(
      form.elements.parentEmail.value,
    );
  };
  bindForm(form, 'registerStudent', '/registration-success/');
});
