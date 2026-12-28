import { start } from '/app.js';
import { byId } from '/shared/ui.js';

start(null, () => {
  const record = JSON.parse(sessionStorage.getItem('cx_registration') || 'null');
  sessionStorage.removeItem('cx_registration');
  if (!record) return location.replace('/login/');
  for (const field of ['name', 'roll', 'email', 'className']) {
    byId(field).textContent = record[field];
  }
  if (record.parentEmailCreated) {
    byId('parent').hidden = false;
    byId('parent-email').textContent = record.parentEmailCreated;
  }
});
