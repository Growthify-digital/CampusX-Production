import { start, save } from '/app.js';
import { byId, esc, table, badge } from '/shared/ui.js';
import { t } from '/shared/language.js';
start(['SUPER_ADMIN'], ({ db }) => {
  table(
    ['Student', 'Parent phone', 'Message', t('status'), 'Action'],
    db.sms.map((log) => [
      esc(log.studentName),
      esc(log.phone),
      esc(log.message),
      badge(log.status, log.status === 'DELIVERED' ? 'green' : log.status === 'FAILED' ? 'red' : 'amber'),
      ['FAILED', 'PENDING'].includes(log.status) && log.attempts < 3
        ? '<button class="btn secondary" data-retry="' + esc(log.id) + '">Send SMS</button>'
        : '—',
    ]),
  );
  byId('records').onclick = (event) => {
    const id = event.target.dataset.retry;
    if (id && confirm('Send this parent SMS now? Messaging charges may apply.'))
      save('retrySms', {}, null, id);
  };
});
