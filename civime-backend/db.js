const { Pool } = require('pg');
require('dotenv').config();

const urlFromEnv =
  process.env.SUPABASE_DB_URL ||
  process.env.DATABASE_URL ||
  (process.env.DB_HOST && process.env.DB_HOST.startsWith('postgres')
    ? process.env.DB_HOST
    : null);

const supabaseCa = process.env.SUPABASE_CA_CERT?.replace(/\\n/g, '\n');
const ssl = {
  rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== 'false',
  ...(supabaseCa ? { ca: supabaseCa } : {}),
};

const pool = urlFromEnv
  ? new Pool({
      connectionString: urlFromEnv,
      // Supabase's CA can be provided explicitly when it is not in Node's default trust store.
      ssl,
      family: 4,
    })
  : new Pool({
      host: process.env.DB_HOST || 'localhost',
      port: Number(process.env.DB_PORT) || 5432,
      database: process.env.DB_NAME || 'civime_db',
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD,
      family: 4,
    });

module.exports = pool;
