import { start, bindForm } from '/app.js';
import { options, byId } from '/shared/ui.js';

start(['TEACHER'], ({ db, students }) => {
  options(
    'studentId',
    students.filter((s) => s.status === 'ACTIVE'),
    (s) => `${s.name} (${s.roll || '—'})`,
  );
  options('subjectId', db.subjects);
  const updateMax = () => {
    byId('score').max = byId('max').value;
  };
  byId('max').oninput = updateMax;
  updateMax();
  bindForm(document.querySelector('form'), 'addMarks', '/manage-marks/');
});
