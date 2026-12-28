import { start, bindForm } from '/app.js';
import { byId, options, badge, table, esc } from '/shared/ui.js';
import { t } from '/shared/language.js';

start(['COLLEGE_ADMIN', 'TEACHER'], ({ db, user, students, subjectName, studentName }) => {
  if (user.role === 'TEACHER') {
    byId('teacher-panel').hidden = false;
    options('subjectId', db.subjects);
    byId('date').value = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata' }).format(new Date());
    byId('date').max = byId('date').value;
    const active = students.filter((s) => s.status === 'ACTIVE');
    const classes = new Set(active.map((s) => s.className || 'Unassigned'));
    for (const name of classes) byId('className').add(new Option(name, name));

    function loadStatuses() {
      const chosen = byId('className').value;
      byId('roster').replaceChildren();
      for (const student of active) {
        if (chosen && (student.className || 'Unassigned') !== chosen) continue;
        const existing = db.attendance.find(
          (a) =>
            a.studentId === student.id &&
            a.subjectId === byId('subjectId').value &&
            a.date === byId('date').value,
        );
        const row = byId('row').content.cloneNode(true);
        row.querySelector('b').textContent = student.name;
        row.querySelector('.student-id').textContent = student.roll || student.email;
        const select = row.querySelector('select');
        select.name = 'status_' + student.id;
        select.value = existing?.status || 'PRESENT';
        byId('roster').append(row);
      }
    }
    byId('className').onchange = loadStatuses;
    byId('date').onchange = loadStatuses;
    byId('subjectId').onchange = loadStatuses;
    loadStatuses();
    if (!active.length || !db.subjects.length) {
      byId('roster').textContent = 'Add an active student and subject to take attendance.';
      document.querySelector('[type=submit]').disabled = true;
    }
    bindForm(document.querySelector('form'), 'saveAttendance');
  }
  table(
    ['Date', 'Subject', 'Student', t('status')],
    db.attendance
      .slice(-15)
      .reverse()
      .map((a) => [
        esc(a.date),
        esc(subjectName(a.subjectId)),
        esc(studentName(a.studentId)),
        badge(a.status, a.status === 'PRESENT' ? 'green' : 'red'),
      ]),
  );
});
