require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: Number(process.env.DB_PORT) || 5432,
});

async function run() {
  try {
    const roles = await pool.query('SELECT * FROM roles ORDER BY id');
    const usuarios = await pool.query('SELECT id, nombre, correo, rol_id, activo FROM usuarios ORDER BY id');
    console.log('ROLES:', roles.rows);
    console.log('USUARIOS:', usuarios.rows);
  } catch (err) {
    console.error('ERROR:', err.message);
  } finally {
    await pool.end();
  }
}

run();