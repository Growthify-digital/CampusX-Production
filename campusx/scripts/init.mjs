import { readFile } from 'node:fs/promises';
import { openDatabase } from './local.mjs';
import { email, check } from '../server/validation.js';
import { one } from '../server/db.js';

const db = await openDatabase();
if (!db) throw new Error('Set DATABASE_URL or LOCAL_DATABASE_DIR in .env.local');
try {
  const owner = email(process.env.SUPER_ADMIN_EMAIL);
  const { exists } = await one(db, "select to_regclass('campusx.users') is not null as exists");
  if (!exists) {
    const schema = await readFile(new URL('../database/schema.sql', import.meta.url), 'utf8');
    if (db.exec) await db.exec(schema);
    else await db.transaction((tx) => tx.query(schema));
  }
  await db.query(
    "insert into campusx.users(name,role,email) values ('Super Admin','SUPER_ADMIN',$1) on conflict do nothing",
    [owner],
  );
  const saved = await one(db, "select email from campusx.users where role='SUPER_ADMIN'");
  check(
    saved?.email === owner,
    'The database already has another owner or this email is in use. Nothing was changed.',
  );
  console.log('CampusX database and Super Admin verified.');
} finally {
  await db.close();
}
