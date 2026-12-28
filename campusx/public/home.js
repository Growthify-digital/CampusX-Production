import { start } from '/app.js';

// The homepage is public. Signed-in users go to their own dashboard.
start(null, () => {
  document.querySelector('.hero').setAttribute('aria-labelledby', 'headline');
});
