import { start } from '/app.js';

start(null, () => {
  document.getElementById('home').onclick = () => location.assign('/');
});
