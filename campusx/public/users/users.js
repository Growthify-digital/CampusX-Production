import { start } from '/app.js';
import { esc, roleName, table } from '/shared/ui.js';
import { t } from '/shared/language.js';
import { accountControls, enableAccountControls } from '/shared/admin.js';

start(['SUPER_ADMIN', 'COLLEGE_ADMIN'], ({ db, user }) => {
  document.getElementById('create').hidden = user.role !== 'COLLEGE_ADMIN';
  table(
    [
      'Name',
      t('email'),
      'Role',
      'College',
      ...(user.role === 'COLLEGE_ADMIN' ? ['Mobile', 'Parent SMS'] : []),
      t('status'),
      'Action',
    ],
    db.users.map((account) => [
      esc(account.name),
      esc(account.email),
      roleName(account.role),
      esc(db.colleges.find((c) => c.id === account.collegeId)?.name || 'Platform'),
      ...(user.role === 'COLLEGE_ADMIN' ? [esc(account.mobile), esc(account.parentPhone)] : []),
      ...accountControls(account, user),
    ]),
  );
  enableAccountControls();
});
