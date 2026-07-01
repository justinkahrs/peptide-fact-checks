import pg from "pg";

let pool: pg.Pool | null = null;

const getPool = () => {
  if (!process.env.DATABASE_URL) return null;

  pool ??= new pg.Pool({
    connectionString: process.env.DATABASE_URL,
    max: 8,
    idleTimeoutMillis: 10_000,
  });

  return pool;
};

export const query = async <T extends pg.QueryResultRow = pg.QueryResultRow>(
  text: string,
  values: unknown[] = [],
) => {
  const activePool = getPool();
  if (!activePool) {
    throw new Error("DATABASE_URL is not configured.");
  }

  return activePool.query<T>(text, values);
};

export const tryQuery = async <T extends pg.QueryResultRow = pg.QueryResultRow>(
  text: string,
  values: unknown[] = [],
) => {
  if (!process.env.DATABASE_URL) {
    return null;
  }

  try {
    return await query<T>(text, values);
  } catch (error) {
    console.warn("Database query failed; using fallback data where available.", error);
    return null;
  }
};
