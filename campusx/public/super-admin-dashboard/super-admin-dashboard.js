import { start } from '/app.js';
import { stats } from '/shared/ui.js';
import { applicationTable } from '/shared/admin.js';

start(['SUPER_ADMIN'], ({ db, students }) => {
  stats([
    ['🏫', db.colleges.length, 'colleges'],
    ['⏳', db.applications.filter((a) => a.status === 'PENDING').length, 'applications'],
    ['🎓', students.length, 'students'],
    ['✉️', db.sms.length, 'smsLogs'],
  ]);
  applicationTable(db.applications.slice(-5).reverse());
});
