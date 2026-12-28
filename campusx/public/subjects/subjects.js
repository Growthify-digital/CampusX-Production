import { start } from '/app.js';
import { byId, esc, table } from '/shared/ui.js';

start(['COLLEGE_ADMIN', 'TEACHER'], ({ db, user }) => {
  byId('create').hidden = user.role !== 'COLLEGE_ADMIN';
  table(
    ['Subject', 'Subject code'],
    db.subjects.map((s) => [esc(s.name), esc(s.code)])
  );
});
