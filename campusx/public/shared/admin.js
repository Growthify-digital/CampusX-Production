import { save } from '/app.js';
import { t } from './language.js';
import { byId, badge, esc, table } from './ui.js';

export function applicationTable(applications) {
  const colors = { APPROVED: 'green', REJECTED: 'red', PENDING: 'amber' };
  table(
    ['College', 'City', 'College email', 'Administrator', 'Admin email', 'Mobile', t('status'), 'Action'],
    applications.map((item) => [
      esc(item.name),
      esc(item.city),
      esc(item.email),
      esc(item.admin),
      esc(item.adminEmail),
      esc(item.phone),
      badge(item.status, colors[item.status]),
      item.status !== 'PENDING'
        ? '—'
        : `
      <button class="btn success" data-approve="${esc(item.id)}">Approve</button>
      <button class="btn danger" data-reject="${esc(item.id)}">Reject</button>`,
    ]),
  );
  byId('records').onclick = (event) => {
    const { approve, reject } = event.target.dataset;
    if (approve) {
      if (
        confirm(
          'Have you verified the college, administrator email and mobile number? Approval creates the admin account.',
        )
      )
        save('approveApp', {}, null, approve);
    }
    if (reject && confirm('Reject this application?')) save('rejectApp', {}, null, reject);
  };
}

export function accountControls(account, current) {
  const active = account.status === 'ACTIVE';
  const button =
    account.id === current.id || account.role === 'SUPER_ADMIN'
      ? '—'
      : `<button class="btn secondary" data-account="${esc(account.id)}">${active ? 'Suspend' : 'Activate'}</button>`;
  return [badge(account.status, active ? 'green' : 'amber'), button];
}

export function enableAccountControls() {
  byId('records').onclick = (event) => {
    const id = event.target.dataset.account;
    if (id && confirm('Change this account’s access? Check contact details before activation.'))
      save('toggleUser', {}, null, id);
  };
}
