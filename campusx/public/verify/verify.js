import { start, bindForm } from '/app.js';
import { byId } from '/shared/ui.js';
start(null, ({ auth }) => {
  if (!auth.flow) return location.replace('/login/?error=expired');
  byId('sent').textContent = 'Enter the SMS code sent to your number ending in ' + auth.flow.lastDigits + '.';
  byId('passwords').hidden = byId('passwords').disabled = !auth.flow.setup;
  bindForm(document.querySelector('form'), 'verifyOtp');
});
