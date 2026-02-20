import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { DB_HOST, DB_NAME, DB_USER, DB_PASSWORD, DB_PORT } = process.env;

if (!DB_HOST || !DB_NAME || !DB_USER || !DB_PASSWORD || !DB_PORT) {
  console.error('Missing environment variables:', {
    DB_HOST,
    DB_NAME,
    DB_USER,
    DB_PASSWORD: DB_PASSWORD ? '***' : undefined,
    DB_PORT,
  });
  process.exit(1);
}

const pool = new pg.Pool({
  host: DB_HOST,
  database: DB_NAME,
  user: DB_USER,
  password: DB_PASSWORD,
  port: Number(DB_PORT),
  idleTimeoutMillis: 30000,
  ssl: { rejectUnauthorized: false }
});

export const initUsersTable = async (): Promise<void> => {
  try {
    await pool.query(`DROP TABLE IF EXISTS users CASCADE;`);

    await pool.query(`CREATE EXTENSION IF NOT EXISTS "pgcrypto";`);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name       VARCHAR(255) NOT NULL,
        email      VARCHAR(255) UNIQUE,
        dni        VARCHAR(20)  UNIQUE NOT NULL,
        password   VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS travel_plans (
        id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        name       VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS saved_flights (
        id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        travel_plan_id UUID NOT NULL REFERENCES travel_plans(id) ON DELETE CASCADE,
        mongodb_id     VARCHAR(255) NOT NULL,
        created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    console.log('Users table created successfully');
  } catch (error) {
    console.error('Error creating users table:', error);
    throw error;
  }
};

export default pool;
