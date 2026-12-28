import { start } from '/app.js';
import { esc, badge, table } from '/shared/ui.js';
import { t } from '/shared/language.js';
import { accountControls, enableAccountControls } from '/shared/admin.js';

start(['COLLEGE_ADMIN'], ({ user, students }) => {
  table(
    [t('rollNumber'), 'Name', t('email'), 'Class', 'Mobile', 'Parent SMS', t('status'), 'Action'],
    students.map((student) => [
      badge(student.roll || '—'),
      esc(student.name),
      esc(student.email),
      esc(student.className || '—'),
      esc(student.mobile),
      esc(student.parentPhone),
      ...accountControls(student, user),
    ]),
  );
  enableAccountControls();
});
