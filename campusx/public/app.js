// Shared page startup, session checks and requests to the CampusX API.
import { addNavigation, dashboards } from './shared/navigation.js';
import { setUpLanguageAndTheme } from './shared/language.js';
import { toast } from './shared/ui.js';

async function request(action, data = {}, key) {
  const response = await fetch('/api/campus/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, data, key }),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Request failed');
  return result;
}

// A null role list means a public page. An empty list allows any signed-in role.
export async function start(roles, setup) {
  try {
    const { db, session, auth } = await request('state');
    const user = db.users.find((item) => item.id === session?.id);
    if (roles && !user) return location.replace('/login/');
    if (user && (!roles || (roles.length && !roles.includes(user.role)))) {
      return location.replace(dashboards[user.role]);
    }

    const child =
      user?.role === 'PARENT'
        ? db.users.find((item) => item.id === user.linkedStudentId && item.role === 'STUDENT')
        : null;
    const collegeName = db.colleges.find((c) => c.id === user?.collegeId)?.name || 'All colleges';
    const students = db.users.filter((item) => item.role === 'STUDENT');
    const teachers = db.users.filter((item) => item.role === 'TEACHER');
    const subjectName = (id) => db.subjects.find((item) => item.id === id)?.name || '';
    const studentName = (id) => students.find((item) => item.id === id)?.name || 'Student';

    if (user) addNavigation(user, () => save('logout', {}, '/'));
    setUpLanguageAndTheme();
    if (!user && !db.colleges.length) {
      document
        .querySelectorAll('[data-go="/register-student/"],.student-signup')
        .forEach((link) => (link.hidden = true));
    }
    await setup({ db, auth, user, students, teachers, child, collegeName, subjectName, studentName });

    document.addEventListener('click', (event) => {
      const link = event.target.closest('[data-go]');
      if (link) location.assign(link.dataset.go);
    });
    document.querySelector('main').hidden = false;
    const message = sessionStorage.getItem('cx_flash');
    if (message) {
      sessionStorage.removeItem('cx_flash');
      toast(message);
    }
  } catch (error) {
    console.error(error);
    document.body.textContent = 'CampusX could not load this page. ' + error.message;
  }
}

export async function save(action, data, destination, key) {
  try {
    const result = await request(action, data, key);
    if (result.registered) sessionStorage.setItem('cx_registration', JSON.stringify(result.registered));
    if (result.message) sessionStorage.setItem('cx_flash', result.message);
    if (result.needsOtp) return location.assign('/verify/');
    if (action === 'verifyOtp') {
      sessionStorage.removeItem('cx_registration');
      return location.replace(dashboards[result.role]);
    }
    if (action === 'logout') {
      sessionStorage.removeItem('cx_registration');
      return location.replace('/');
    }
    if (destination) location.assign(destination);
    else location.reload();
  } catch (error) {
    toast(error.message);
  }
}

export function bindForm(form, action, destination, key) {
  for (const [original, repeated] of [
    ['password', 'confirmPassword'],
    ['parentPassword', 'confirmParentPassword'],
  ]) {
    const a = form.elements[original],
      b = form.elements[repeated];
    if (!a || !b) continue;
    const compare = () =>
      b.setCustomValidity(a.value && b.value && a.value !== b.value ? 'Passwords do not match.' : '');
    a.addEventListener('input', compare);
    b.addEventListener('input', compare);
  }
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (action === 'saveAttendance') {
      const absent = [...form.querySelectorAll('select[name^="status_"]')].filter(
        (item) => item.value === 'ABSENT',
      ).length;
      if (
        absent &&
        !confirm('Save attendance with ' + absent + ' absent? Each new absence will trigger a parent SMS.')
      )
        return;
    }
    const submit = form.querySelector('button[type="submit"]');
    if (submit?.disabled) return;
    if (submit) submit.disabled = true;
    await save(action, Object.fromEntries(new FormData(form)), destination, key);
    if (submit) submit.disabled = false;
  });
}

window.addEventListener('pageshow', (event) => {
  if (event.persisted) location.reload();
});
