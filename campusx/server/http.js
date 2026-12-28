import { database } from './db.js';
import { configured } from './providers.js';
import { action } from './actions.js';
import { begin, session } from './auth.js';
import { smsStatus } from './attendance.js';
import { Problem, check, token } from './validation.js';

function requestCookies(header = '') {
  return Object.fromEntries(
    header
      .split(';')
      .map((x) => x.trim().split('='))
      .filter(
        ([name, value]) => ['cx', 'cx_flow', 'cx_state'].includes(name) && /^[0-9a-f]{64}$/.test(value),
      ),
  );
}
function reply(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(data));
}
function redirect(res, to) {
  res.statusCode = 303;
  res.setHeader('Location', to);
  res.end();
}
async function body(req, form = false) {
  const mime = req.headers['content-type']?.split(';')[0];
  check(
    mime === (form ? 'application/x-www-form-urlencoded' : 'application/json'),
    'Unsupported request type.',
    415,
  );
  const max = 128 * 1024;
  check(!(Number(req.headers['content-length']) > max), 'Request too large.', 413);
  let value = req.body;
  if (value === undefined) {
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      check(size <= max, 'Request too large.', 413);
      chunks.push(chunk);
    }
    value = Buffer.concat(chunks).toString('utf8');
  }
  if (typeof value === 'string') {
    try {
      value = form ? Object.fromEntries(new URLSearchParams(value)) : JSON.parse(value);
    } catch {
      throw new Problem(400, 'Invalid request.');
    }
  }
  check(value && typeof value === 'object' && JSON.stringify(value).length <= max, 'Invalid request.');
  return value;
}

async function google(ctx, url, res) {
  const { providers, cookies, set } = ctx;
  try {
    if (await session(ctx)) return redirect(res, '/');
    const values = url.searchParams;
    if (!values.has('code') && !values.has('error')) {
      const state = token();
      set('cx_state', state, 300);
      return redirect(res, providers.authorizationUrl(state));
    }
    set('cx_state', '', 0);
    check(cookies.cx_state && values.get('state') === cookies.cx_state && values.get('code'));
    const identity = await providers.identity(values.get('code'));
    await begin(ctx, 'google', identity);
    return redirect(res, '/verify/');
  } catch (e) {
    const reason = e.status === 429 ? 'wait' : e.status === 503 ? 'sms' : 'google';
    return redirect(res, '/login/?error=' + reason);
  }
}

// Vercel and the local Node server use the same handlers. Tests inject isolated dependencies.
export function handler(route, options = {}) {
  return async function (req, res) {
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('Referrer-Policy', 'no-referrer');
    try {
      const preview = process.env.VERCEL_ENV === 'preview' && process.env.VERCEL_URL;
      const origin = preview
        ? 'https://' + preview
        : process.env.APP_ORIGIN?.replace(/\/$/, '') ||
          (process.env.VERCEL ? 'https://campusx-liard.vercel.app' : 'http://localhost:8789');
      const expected = new URL(origin);
      const secure = expected.protocol === 'https:';
      check(
        secure || (!process.env.VERCEL && expected.hostname === 'localhost'),
        'Use a secure site origin.',
        503,
      );
      const url = new URL(req.url, origin);
      check(
        url.origin === origin && req.headers.host === expected.host,
        'Open CampusX at its configured site address.',
        403,
      );
      const values = [];
      const ctx = {
        db: options.db ?? (process.env.DATABASE_URL ? database() : null),
        providers: options.providers ?? configured(process.env, origin),
        ip: process.env.VERCEL
          ? String(req.headers['x-vercel-forwarded-for'] || req.headers['x-real-ip'] || 'unknown')
              .split(',')[0]
              .trim()
          : req.socket.remoteAddress,
        cookies: requestCookies(req.headers.cookie),
        set(name, value, seconds) {
          values.push(
            name +
              '=' +
              value +
              '; Path=/; HttpOnly; SameSite=Lax; Max-Age=' +
              seconds +
              (secure ? '; Secure' : ''),
          );
          res.setHeader('Set-Cookie', values);
        },
      };
      if (route === 'google') {
        check(
          req.method === 'GET' && ctx.db && ctx.providers.googleEnabled,
          'Google sign-in is not configured.',
          503,
        );
        return await google(ctx, url, res);
      }
      check(req.method === 'POST', 'Use POST.', 405);
      if (route === 'sms-status') {
        const data = await body(req, true);
        check(
          ctx.providers.validCallback(req.headers['x-twilio-signature'], url.href, data),
          'Invalid SMS callback.',
          403,
        );
        await smsStatus(ctx.db, url.searchParams.get('attempt'), data);
        res.statusCode = 204;
        return res.end();
      }
      check(req.headers.origin === origin, 'Origin not allowed.', 403);
      const response = await action(ctx, await body(req));
      reply(res, 200, response);
    } catch (e) {
      if (e instanceof Problem) return reply(res, e.status, { error: e.message });
      if (e.code === '23505')
        return reply(res, 409, { error: 'This record already exists. Check the email or code.' });
      if (['23503', '23514', '22P02', '22007', '22008'].includes(e.code))
        return reply(res, 400, { error: 'Please check your entries.' });
      console.error('CampusX request failed', route, e.code || e.name);
      reply(res, 503, {
        error: 'CampusX could not complete the request. Check server configuration and try again.',
      });
    }
  };
}
