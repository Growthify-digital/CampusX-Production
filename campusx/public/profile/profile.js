import { start } from '/app.js';
import { byId, roleName } from '/shared/ui.js';
import { t } from '/shared/language.js';

start([], ({ user, collegeName, child }) => {
  byId('name').textContent = user.name;
  byId('email').textContent = user.email;
  byId('role').textContent = roleName(user.role);
  byId('college').textContent = collegeName;
  byId('status').textContent = user.status;
  if (user.role === 'PARENT') {
    byId('linked').hidden = false;
    byId('child').textContent = child?.name || t('noLinkedChild');
  }
  const student = user.role === 'STUDENT' ? user : child;
  if (student) {
    byId('student').hidden = false;
    byId('roll').textContent = student.roll || '—';
    byId('class').textContent = student.className || '—';
  }
});
