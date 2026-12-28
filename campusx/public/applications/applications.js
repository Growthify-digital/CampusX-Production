import { start } from '/app.js';
import { applicationTable } from '/shared/admin.js';

start(['SUPER_ADMIN'], ({ db }) => {
  applicationTable(db.applications);
});
