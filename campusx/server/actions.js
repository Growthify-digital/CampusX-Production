import { state } from './state.js';
import { session, begin, finish, logout, cleanup } from './auth.js';
import { createAccount, applyCollege, review, toggle } from './accounts.js';
import { attendance, retrySms } from './attendance.js';
import { academics } from './academic.js';
import { check } from './validation.js';

const allowed = {
  SUPER_ADMIN: ['approveApp', 'rejectApp', 'toggleUser', 'retrySms'],
  COLLEGE_ADMIN: ['addUser', 'toggleUser', 'addSubject', 'addNotice'],
  TEACHER: ['addAssignment', 'addMarks', 'saveAttendance'],
  STUDENT: ['submitAssignment'],
  PARENT: [],
};
export async function action(ctx, { action: name, data = {}, key }) {
  check(typeof name === 'string' && data && typeof data === 'object' && !Array.isArray(data));
  if (!ctx.db && name === 'state') return state(ctx, null);
  check(ctx.db, 'Set DATABASE_URL in the server environment to enable sign-in and registration.', 503);
  const user = await session(ctx);
  if (name === 'state') return state(ctx, user);
  if (name === 'logout') return logout(ctx);
  if (Math.random() < 0.03) await cleanup(ctx.db);
  if (!user) {
    if (name === 'login' || name === 'startSetup') return begin(ctx, name, data);
    if (name === 'verifyOtp') return finish(ctx, data);
    if (name === 'applyCollege') return applyCollege(ctx, data);
    if (name === 'registerStudent') return createAccount(ctx, data);
    check(false, 'Sign in first.', 401);
  }
  check(allowed[user.role]?.includes(name), 'Permission denied.', 403);
  switch (name) {
    case 'approveApp':
    case 'rejectApp':
      return review(ctx, key, name === 'approveApp');
    case 'toggleUser':
      return toggle(ctx, user, key);
    case 'addUser':
      return createAccount(ctx, data, user);
    case 'saveAttendance':
      return attendance(ctx, user, data);
    case 'retrySms':
      return retrySms(ctx, key);
    default:
      return academics(ctx, user, name, data, key);
  }
}
