import { start } from '/app.js';
import { esc, table, badge } from '/shared/ui.js';
import { t } from '/shared/language.js';

start(['SUPER_ADMIN'], ({ db }) => {
  table(
    ['College', 'Code', 'City', t('status')],
    db.colleges.map((c) => [esc(c.name), esc(c.code), esc(c.city), badge(c.status, 'green')])
  );
});
