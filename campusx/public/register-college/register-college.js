import { start, bindForm } from '/app.js';

start(null, ({ auth }) => {
  if (!auth.configured) {
    document.querySelector('form').hidden = true;
    document.querySelector('.notice').textContent =
      'Applications will open once the server database connection is configured.';
    return;
  }
  bindForm(document.querySelector('form'), 'applyCollege', '/application-success/');
});
