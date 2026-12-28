import { start } from '/app.js';
import { byId, showNotices } from '/shared/ui.js';

start(['COLLEGE_ADMIN', 'STUDENT', 'PARENT'], ({ db, user }) => {
  byId('create').hidden = user.role !== 'COLLEGE_ADMIN';
  showNotices(db.notices);
});
