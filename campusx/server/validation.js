import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
const derive = promisify(scrypt);
export class Problem extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
export function check(ok, message = 'Please check your details.', status = 400) {
  if (!ok) throw new Problem(status, message);
}
export function field(value, label, max = 160) {
  check(
    typeof value === 'string' && value.trim() && value.length <= max && !value.includes('\0'),
    'Enter a valid ' + label + '.',
  );
  return value.trim();
}
export function email(input) {
  const value = field(input, 'email address', 254).toLowerCase();
  check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value), 'Enter a valid email address.');
  return value;
}
export function phone(input) {
  let value = field(input, 'mobile number', 25).replace(/[\s()-]/g, '');
  if (/^\d{10}$/.test(value)) value = '+91' + value;
  check(
    /^\+[1-9]\d{7,14}$/.test(value) && (!value.startsWith('+91') || /^\+91[6-9]\d{9}$/.test(value)),
    'Use a valid mobile number with country code, e.g. +91 followed by 10 digits.',
  );
  return value;
}
export function id(value) {
  check(
    typeof value === 'string' && /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(value),
    'Choose a valid record.',
  );
  return value.toLowerCase();
}
export function day(value) {
  check(
    typeof value === 'string' &&
      /^\d{4}-\d\d-\d\d$/.test(value) &&
      Number.isFinite(Date.parse(value)) &&
      new Date(value).toISOString().slice(0, 10) === value,
    'Choose a valid date.',
  );
  return value;
}
export const token = () => randomBytes(32).toString('hex');
export const digest = (value) => createHash('sha256').update(value).digest('hex');
async function passwordKey(password, salt) {
  return derive(password, salt, 64, { N: 131072, r: 8, p: 1, maxmem: 160 * 1024 * 1024 });
}
export function matching(password, confirm) {
  check(
    typeof password === 'string' && password.trim().length >= 10 && password.length <= 128,
    'Use a password of 10 to 128 characters.',
  );
  check(password === confirm, 'Passwords do not match.');
}
export async function hashPassword(password, confirm) {
  matching(password, confirm);
  const salt = token();
  const result = await passwordKey(password, salt);
  return ['scrypt-v1', salt, result.toString('hex')].join('$');
}
export async function verifyPassword(password, hash) {
  if (typeof password !== 'string' || password.length > 128) return false;
  const [version, salt, expected] = (hash || '').split('$');
  const actual = await passwordKey(password, salt || token());
  return version === 'scrypt-v1' && timingSafeEqual(actual, Buffer.from(expected, 'hex'));
}
