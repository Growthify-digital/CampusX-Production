import { connect } from '../server/db.js';
export async function openDatabase() {
  if (process.env.DATABASE_URL) return connect();
  if (!process.env.LOCAL_DATABASE_DIR) return null;
  const { PGlite } = await import('@electric-sql/pglite');
  return PGlite.create(process.env.LOCAL_DATABASE_DIR);
}
