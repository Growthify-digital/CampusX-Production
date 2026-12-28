import { start, save } from '/app.js';
import { byId } from '/shared/ui.js';

start(null, ({ auth }) => {
  const form = document.querySelector('form');
  const submit = form.querySelector('[type=submit]');
  const setup = byId('setup');
  const google = byId('google');
  const error = byId('auth-error');
  const message = new Map([
    ['google', 'Google sign-in failed. Use the verified email of an approved account.'],
    ['sms', 'SMS could not be sent. Check your account or try again later.'],
    ['wait', 'Please wait before requesting another code.'],
    ['expired', 'Start again to request a new code.'],
  ]).get(new URLSearchParams(location.search).get('error'));
  if (message || !auth.configured || !auth.otp) {
    error.textContent =
      message ||
      (!auth.configured
        ? 'Sign-in is waiting for the server database connection.'
        : 'Mobile verification is not configured yet.');
    error.hidden = false;
  }
  google.disabled = !auth.google || !auth.otp || !auth.configured;
  google.onclick = () => location.assign('/api/google/');
  if (!auth.google) google.title = 'Google sign-in is not configured.';
  let first = false;
  setup.onclick = () => {
    first = !first;
    byId('password-block').hidden = first;
    byId('password').disabled = first;
    setup.textContent = first ? 'Back to password sign-in' : 'First time as Super Admin? Set password';
    document.querySelector('h1').textContent = first ? 'Activate Super Admin' : 'Welcome back';
    byId('email').focus();
  };
  submit.disabled = !auth.configured || !auth.otp;
  form.onsubmit = async (event) => {
    event.preventDefault();
    if (submit.disabled) return;
    submit.disabled = true;
    await save(first ? 'startSetup' : 'login', Object.fromEntries(new FormData(form)));
    submit.disabled = false;
  };
});
