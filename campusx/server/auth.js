import { one } from './db.js';
import {
  Problem,
  check,
  digest,
  token,
  email,
  phone,
  hashPassword,
  matching,
  verifyPassword,
} from './validation.js';

const denied = 'Sign-in unavailable. Check your details and account approval.';
const invalid = 'OTP invalid or expired. Try again or restart sign-in.';
const eligible = `u.status='ACTIVE'
  and (u.role='SUPER_ADMIN' or exists (select 1 from campusx.colleges c where c.id=u.college_id and c.status='APPROVED'))
  and (u.role<>'PARENT' or exists (select 1 from campusx.users s where s.id=u.linked_student_id and s.status='ACTIVE'))`;

export async function limit(db, key, max, seconds) {
  const row = await one(
    db,
    `insert into campusx.limits as l(key_hash,hits,expires_at)
    values($1,1,now()+$2::int * interval '1 second')
    on conflict(key_hash) do update set hits=case when l.expires_at<=now() then 1 else l.hits+1 end,
    expires_at=case when l.expires_at<=now() then excluded.expires_at else l.expires_at end returning hits`,
    digest(key),
    seconds,
  );
  check(row.hits <= max, 'Too many attempts. Please wait before trying again.', 429);
}
export async function cleanup(db) {
  await db.query('delete from campusx.limits where expires_at<now()');
  await db.query('delete from campusx.challenges where expires_at<now()');
  await db.query('delete from campusx.sessions where expires_at<now()');
}
export async function session({ db, cookies }) {
  if (!cookies.cx) return null;
  return one(
    db,
    `select u.id,u.role,u.college_id,u.linked_student_id from campusx.sessions s
    join campusx.users u on u.id=s.user_id where s.token_hash=$1 and s.expires_at>now() and ${eligible}`,
    digest(cookies.cx),
  );
}
export async function logout({ db, cookies, set }) {
  if (cookies.cx) await db.query('delete from campusx.sessions where token_hash=$1', [digest(cookies.cx)]);
  if (cookies.cx_flow)
    await db.query('delete from campusx.challenges where token_hash=$1', [digest(cookies.cx_flow)]);
  set('cx', '', 0);
  set('cx_flow', '', 0);
  return {};
}
function destination(user, providers) {
  if (user.role !== 'SUPER_ADMIN') return user.mobile;
  check(
    providers.superPhone && (!providers.superEmail || providers.superEmail === user.email),
    'Check the Super Admin settings in Vercel.',
    503,
  );
  return phone(providers.superPhone);
}
export async function begin(ctx, mode, data) {
  const { db, ip, providers, set } = ctx;
  await limit(db, 'signin:' + ip, 25, 600);
  if (mode === 'google')
    check(data?.email_verified === true && typeof data.sub === 'string' && data.sub, denied, 403);
  const address = email(data.email);
  await limit(db, 'account:' + address, 10, 600);
  const user = await one(db, `select u.* from campusx.users u where u.email=$1 and ${eligible}`, address);
  if (mode === 'login') {
    const ok = await verifyPassword(data.password, user?.password_hash);
    check(ok && user, denied, 401);
  } else if (mode === 'startSetup') {
    check(user?.role === 'SUPER_ADMIN' && !user.password_hash, denied, 403);
  } else {
    check(mode === 'google' && user && (!user.google_sub || user.google_sub === data.sub), denied, 403);
  }
  const to = destination(user, providers);
  check(providers.otpEnabled, 'SMS verification is not configured yet.', 503);
  await limit(db, 'otp-minute:' + to, 1, 60);
  await limit(db, 'otp-hour:' + to, 5, 3600);
  let sid;
  try {
    sid = await providers.sendCode(to);
  } catch {
    throw new Problem(503, 'Unable to send the SMS code. Please try again later.');
  }
  check(sid, 'SMS service unavailable.', 503);
  const flow = token();
  await db.query(
    `insert into campusx.challenges(token_hash,user_id,verification_sid,destination_hash,google_sub,setup,expires_at)
    values($1,$2,$3,$4,$5,$6,now()+interval '5 minutes')
    on conflict(user_id) do update set token_hash=excluded.token_hash,verification_sid=excluded.verification_sid,
    destination_hash=excluded.destination_hash,google_sub=excluded.google_sub,setup=excluded.setup,
    attempts=0,expires_at=excluded.expires_at`,
    [digest(flow), user.id, sid, digest(to), mode === 'google' ? data.sub : null, !user.password_hash],
  );
  set('cx_flow', flow, 300);
  return { needsOtp: true };
}
export async function pending({ db, cookies, providers }) {
  if (!cookies.cx_flow) return null;
  const row = await one(
    db,
    `select c.setup,u.role,u.email,u.mobile from campusx.challenges c
    join campusx.users u on u.id=c.user_id where c.token_hash=$1 and c.attempts<5 and c.expires_at>now() and ${eligible}`,
    digest(cookies.cx_flow),
  );
  if (!row) return null;
  return { setup: row.setup, lastDigits: destination(row, providers).slice(-4) };
}
export async function finish(ctx, data) {
  const { cookies, db, set, providers } = ctx;
  check(cookies.cx_flow && typeof data.code === 'string' && /^\d{4,10}$/.test(data.code), invalid, 401);
  const hash = digest(cookies.cx_flow);
  const flow = await pending(ctx);
  check(flow, invalid, 401);
  if (flow.setup) matching(data.password, data.confirmPassword);
  const row = await one(
    db,
    `update campusx.challenges set attempts=attempts+1
    where token_hash=$1 and expires_at>now() and attempts<5 returning *`,
    hash,
  );
  check(row, invalid, 401);
  let approved;
  try {
    approved = await providers.verifyCode(row.verification_sid, data.code);
  } catch {
    throw new Problem(503, 'SMS verification unavailable. Restart sign-in.');
  }
  check(approved, invalid, 401);
  const password = row.setup ? await hashPassword(data.password, data.confirmPassword) : null;
  const fresh = token();
  const role = await db.transaction(async (tx) => {
    const current = await one(
      tx,
      `select u.* from campusx.users u where u.id=$1 and ${eligible} for update`,
      row.user_id,
    );
    check(
      current &&
        row.destination_hash === digest(destination(current, providers)) &&
        row.setup === !current.password_hash &&
        (!row.google_sub || !current.google_sub || row.google_sub === current.google_sub),
      invalid,
      401,
    );
    const consumed = await one(
      tx,
      `delete from campusx.challenges where token_hash=$1 and expires_at>now() returning user_id`,
      hash,
    );
    check(consumed, invalid, 401);
    await tx.query(
      'update campusx.users set password_hash=coalesce(password_hash,$1),google_sub=coalesce(google_sub,$2) where id=$3',
      [password, row.google_sub, current.id],
    );
    if (cookies.cx) await tx.query('delete from campusx.sessions where token_hash=$1', [digest(cookies.cx)]);
    await tx.query(
      "insert into campusx.sessions(token_hash,user_id,expires_at) values($1,$2,now()+interval '8 hours')",
      [digest(fresh), current.id],
    );
    return current.role;
  });
  set('cx', fresh, 28800);
  set('cx_flow', '', 0);
  return { role };
}
