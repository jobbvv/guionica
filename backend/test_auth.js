require('dotenv').config();
const bcrypt = require('bcrypt');
const { Pool } = require('pg');

const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT,
});

(async () => {
  try {
    const res = await pool.query(
      "SELECT id, correo, activo, rol_id, password_hash FROM usuarios WHERE correo = 'prueba@guionica.com'"
    );
    if (!res.rows.length) {
      console.log('SIN_FILA');
    } else {
      const u = res.rows[0];
      const coincide = await bcrypt.compare('Prueba1234', u.password_hash);
      console.log('RESULTADO:', { id: u.id, correo: u.correo, activo: u.activo, rol_id: u.rol_id, coincide });
    }
  } catch (e) {
    console.log('ERROR:', e.message);
  } finally {
    await pool.end();
  }
})();
