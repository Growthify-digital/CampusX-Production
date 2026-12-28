import { t } from './language.js';
import { esc, roleName } from './ui.js';

export const dashboards = {
  SUPER_ADMIN: '/super-admin-dashboard/',
  COLLEGE_ADMIN: '/admin-dashboard/',
  TEACHER: '/teacher-dashboard/',
  STUDENT: '/student-dashboard/',
  PARENT: '/parent-dashboard/',
};

function menu(role) {
  const items = [[dashboards[role], '▦', 'overview']];
  switch (role) {
    case 'SUPER_ADMIN':
      return items.concat([
        ['/applications/', '▣', 'applications'],
        ['/colleges/', '⌂', 'colleges'],
        ['/users/', '♙', 'users'],
        ['/sms/', '✉', 'smsLogs'],
      ]);
    case 'COLLEGE_ADMIN':
      return items.concat([
        ['/users/', '♙', 'users'],
        ['/students/', '♙', 'students'],
        ['/teachers/', '♟', 'teachers'],
        ['/subjects/', '▤', 'subjects'],
        ['/manage-attendance/', '▦', 'attendance'],
        ['/manage-assignments/', '▧', 'assignments'],
        ['/manage-marks/', '◫', 'marks'],
        ['/notices/', '◉', 'notices'],
      ]);
    case 'TEACHER':
      return items.concat([
        ['/manage-attendance/', '▦', 'attendance'],
        ['/manage-assignments/', '▧', 'assignments'],
        ['/manage-marks/', '◫', 'marks'],
        ['/subjects/', '▤', 'mySubjects'],
      ]);
    default:
      return items.concat([
        ['/attendance/', '▦', 'attendance'],
        ['/marks/', '◫', 'marks'],
        ['/assignments/', '▧', 'assignments'],
        ['/notices/', '◉', 'notices'],
      ]);
  }
}

export function addNavigation(user, logout) {
  const page = document.querySelector('main');
  const links = menu(user.role);
  const profile = ['/profile/', '♙', 'profile'];
  const initials = user.name
    .split(' ')
    .map((word) => word[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
  function item([path, icon, key], mobile = false) {
    const active = location.pathname === path;
    const label = mobile ? `<b>${icon}</b>${t(key)}` : `${icon} &nbsp; ${t(key)}`;
    return `<button class="${mobile ? '' : 'sidebtn'}${active ? ' active' : ''}"
      data-go="${path}" ${active ? 'aria-current="page"' : ''}>${label}</button>`;
  }
  const shell = document.createElement('div');
  shell.className = 'shell';
  shell.innerHTML = `
    <aside class="sidebar">
      <div class="sidebrand"><div class="mark">C</div>CampusX</div>
      <div class="sidegroup">${t('workspace')}</div>
      ${links.map((link) => item(link)).join('')}
      <div class="sidegroup">${t('account')}</div>
      ${item(profile)}
      <button class="sidebtn" data-logout>↪ &nbsp; ${t('signOut')}</button>
    </aside>
    <div class="main">
      <header class="topbar">
        <div class="brand"><div class="mark">C</div>CampusX</div>
        <div class="top-actions">
          <div class="ctrl-group" id="controls"></div>
          <span class="user-chip">${esc(user.name)} · ${roleName(user.role)}</span>
          <button class="avatar" data-go="/profile/" aria-label="${t('profile')}">${esc(initials)}</button>
          <button class="btn ghost" data-logout>${t('logout')}</button>
        </div>
      </header>
      <nav class="nav">${links.map((link) => item(link, true)).join('')}</nav>
    </div>`;
  page.replaceWith(shell);
  shell.querySelector('.topbar').after(page);
  shell.querySelectorAll('[data-logout]').forEach((button) => (button.onclick = logout));
}
