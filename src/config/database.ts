import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const {
  DB_HOST,
  DB_NAME,
  DB_USER,
  DB_PASSWORD,
  DB_PORT,
} = process.env;

if (!DB_HOST || !DB_NAME || !DB_USER || !DB_PASSWORD || !DB_PORT) {
  console.error('Variables de entorno faltantes:', {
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
  ssl: {
    rejectUnauthorized: false,
  },
});

export const initDB = async (): Promise<void> => {
  try {

    await pool.query(`
      CREATE EXTENSION IF NOT EXISTS "pgcrypto";
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        nombre     VARCHAR(255) NOT NULL,
        correo     VARCHAR(255) UNIQUE NOT NULL,
        dni        VARCHAR(20)  UNIQUE NOT NULL,
        contrasena VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS viajes (
        id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        nombre     VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS viaje_usuarios (
        viaje_id UUID REFERENCES viajes(id) ON DELETE CASCADE,
        user_id  UUID REFERENCES users(id)  ON DELETE CASCADE,
        PRIMARY KEY (viaje_id, user_id)
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS dinero (
        id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        viaje_id   UUID REFERENCES viajes(id) ON DELETE CASCADE,
        total      DECIMAL(10,2) DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS gastos (
        id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        dinero_id   UUID REFERENCES dinero(id) ON DELETE CASCADE,
        monto       DECIMAL(10,2) NOT NULL,
        descripcion TEXT,
        created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS actividades (
        id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        nombre        VARCHAR(255) NOT NULL,
        costo         DECIMAL(10,2) DEFAULT 0,
        direccion     TEXT,
        hora          VARCHAR(50),
        webscrape_url TEXT,
        viaje_id      UUID REFERENCES viajes(id) ON DELETE CASCADE,
        created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS transportes (
        id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        tipo          VARCHAR(100) NOT NULL,
        costo         DECIMAL(10,2) DEFAULT 0,
        webscrape_url TEXT,
        viaje_id      UUID REFERENCES viajes(id) ON DELETE CASCADE,
        created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    console.log('Tablas creadas correctamente');
  } catch (error) {
    console.error('Error al crear tablas:', error);
    throw error;
  }
};

export default pool;
pool.query("SELECT NOW()")
  .then(res => {
    console.log("✅ Conectado a PostgreSQL");
    console.log("Hora del servidor:", res.rows[0]);
  })
  .catch(err => {
    console.error("❌ Error conectando a la DB:", err);
  });
