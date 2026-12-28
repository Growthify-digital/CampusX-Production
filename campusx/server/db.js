import pg from 'pg';

let postgres;
export function connect(connectionString = process.env.DATABASE_URL) {
  if (!connectionString) throw new Error('DATABASE_URL is missing');
  const url = new URL(connectionString);
  // SSL URL options override pg's verified TLS settings. Configure TLS here.
  for (const key of ['ssl', 'sslmode', 'sslcert', 'sslkey', 'sslrootcert']) url.searchParams.delete(key);
  const ca = process.env.DATABASE_CA?.replaceAll('\\n', '\n');
  const pool = new pg.Pool({
    connectionString: url.toString(),
    max: 3,
    connectionTimeoutMillis: 8000,
    idleTimeoutMillis: 10000,
    ssl: { rejectUnauthorized: true, ...(ca ? { ca } : {}) },
  });
  pool.on('error', () => console.error('Database connection interrupted'));
  return {
    query: (...args) => pool.query(...args),
    close: () => pool.end(),
    async transaction(work) {
      const tx = await pool.connect();
      try {
        await tx.query('BEGIN');
        const out = await work(tx);
        await tx.query('COMMIT');
        return out;
      } catch (e) {
        await tx.query('ROLLBACK').catch(() => {});
        throw e;
      } finally {
        tx.release();
      }
    },
  };
}
export function database() {
  return (postgres ??= connect());
}
export async function rows(db, sql, ...args) {
  return (await db.query(sql, args)).rows;
}
export async function one(db, sql, ...args) {
  return (await rows(db, sql, ...args))[0];
}
