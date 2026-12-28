import { t } from './language.js';

export const byId = (id) => document.getElementById(id);

export function esc(value) {
  const chars = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(value ?? '').replace(/[&<>"']/g, (ch) => chars[ch]);
}

export function roleName(role) {
  return {
    SUPER_ADMIN: 'Super Admin',
    COLLEGE_ADMIN: 'College Admin',
    TEACHER: t('teachers'),
    STUDENT: t('students'),
    PARENT: t('parentRole'),
  }[role];
}

export function toast(message) {
  const alert = document.createElement('div');
  alert.className = 'toast';
  alert.setAttribute('role', 'status');
  alert.textContent = message;
  document.body.append(alert);
  setTimeout(() => alert.remove(), 3000);
}

export function stats(items) {
  byId('stats').innerHTML = items
    .map(
      ([icon, value, key]) => `
    <div class="stat">
      <div class="symbol">${icon}</div>
      <strong>${esc(value)}</strong>
      <span>${t(key)}</span>
    </div>`
    )
    .join('');
}

export function badge(value, color = '') {
  return `<span class="badge ${color}">${esc(value)}</span>`;
}

// Cells can contain buttons and badges. Escape database text with esc() first.
export function table(headers, rows) {
  const container = byId('records');
  if (!rows.length) {
    container.innerHTML = '<div class="card empty">No records yet.</div>';
    return;
  }
  container.innerHTML = `
    <div class="card tablewrap">
      <table>
        <thead><tr>${headers.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead>
        <tbody>${rows.map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody>
      </table>
    </div>`;
}

export function options(id, rows, label = (row) => row.name) {
  const select = byId(id);
  for (const row of rows) select.add(new Option(label(row), row.id));
}

export function showNotices(items) {
  byId('notices').innerHTML =
    items
      .slice()
      .reverse()
      .map(
        (n) => `
    <div class="card">
      <b>${esc(n.title)}</b>
      <p class="small muted card-description">${esc(n.body)}</p>
      <small class="muted">${esc(n.date)}</small>
    </div>`
      )
      .join('') || '<div class="card empty">No notices available.</div>';
}

export function studentSummary(db, student) {
  const records = db.attendance.filter((a) => a.studentId === student.id);
  const present = records.filter((a) => a.status === 'PRESENT').length;
  const marks = db.marks.filter((m) => m.studentId === student.id);
  const total = marks.reduce((sum, entry) => sum + entry.score / entry.max, 0);
  return {
    attendance: records.length ? Math.round((present / records.length) * 100) + '%' : '—',
    average: marks.length ? Math.round((total / marks.length) * 100) + '%' : '—',
  };
}
