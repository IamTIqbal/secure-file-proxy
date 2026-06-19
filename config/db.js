const { Pool } = require('pg');
const logger = require('../src/utils/logger');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
});

async function connectDB() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS files (
        id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
        original_name VARCHAR(255) NOT NULL,
        stored_name  VARCHAR(255) NOT NULL UNIQUE,
        mime_type    VARCHAR(100) NOT NULL DEFAULT 'application/octet-stream',
        size         BIGINT      NOT NULL,
        encryption_key TEXT      NOT NULL,
        storage_path TEXT,
        owner        VARCHAR(255) NOT NULL DEFAULT 'anonymous',
        checksum     VARCHAR(64),
        created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    logger.info('PostgreSQL connected and schema ready');
  } catch (err) {
    logger.error(`DB connection failed: ${err.message}`);
    process.exit(1);
  }
}

module.exports = { pool, connectDB };
