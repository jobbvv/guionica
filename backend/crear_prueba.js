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
    const hash = await bcrypt.hash('Prueba1234', 10);
    const check = await pool.query("SELECT id, correo, activo, rol_id FROM usuarios WHERE correo = 'prueba@guionica.com'");
    if (check.rows.length === 0) {
      const rol = await pool.query("SELECT id FROM roles WHERE nombre = 'estudiante' LIMIT 1");
      const ins = await pool.query(
        `INSERT INTO usuarios (nombre, correo, celular, password_hash, rol_id, activo)
         VALUES ($1, $2, $3, $4, $5, TRUE)
         RETURNING id, correo, activo, rol_id`,
        ['Usuario Prueba', 'prueba@guionica.com', '3000000000', hash, rol.rows[0].id]
      );
      console.log('INSERTADO:', ins.rows[0]);
    } else {
      const upd = await pool.query(
        "UPDATE usuarios SET password_hash = $1, activo = TRUE WHERE correo = 'prueba@guionica.com' RETURNING id, correo, activo, rol_id",
        [hash]
      );
      console.log('ACTUALIZADO:', upd.rows[0]);
    }
  } catch (err) {
    console.log('ERROR:', err.message);
  } finally {
    await pool.end();
  }
})();
