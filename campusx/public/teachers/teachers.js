import { start } from '/app.js';
import { esc, roleName, table } from '/shared/ui.js';
import { t } from '/shared/language.js';
import { accountControls, enableAccountControls } from '/shared/admin.js';

start(['COLLEGE_ADMIN'], ({ db, user, teachers }) => {
  table(
    ['Name', t('email'), 'Role', 'College', t('status'), 'Action'],
    teachers.map((account) => [
      esc(account.name),
      esc(account.email),
      roleName(account.role),
      esc(db.colleges.find((c) => c.id === account.collegeId)?.name || 'Platform'),
      ...accountControls(account, user),
    ])
  );
  enableAccountControls();
});
