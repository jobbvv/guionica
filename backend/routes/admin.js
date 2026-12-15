const express = require('express');
const crypto = require('crypto');
const bcrypt = require('bcrypt');
const { Pool } = require('pg');
const router = express.Router();

const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: Number(process.env.DB_PORT) || 5432,
});

const { verificarToken, permitirRoles } = require('../middleware/authMiddleware');

async function adjuntarRol(req, res, next) {
  try {
    if (!req.usuario) {
      return res.status(401).json({ error: 'Usuario no autenticado' });
    }
    if (!req.usuario.rol && req.usuario.rol_id) {
      const { rows } = await pool.query('SELECT nombre FROM roles WHERE id = $1', [req.usuario.rol_id]);
      if (rows.length) {
        req.usuario.rol = rows[0].nombre;
      }
    }
    next();
  } catch (err) {
    next(err);
  }
}

router.use(verificarToken, adjuntarRol, permitirRoles('admin', 'administrador'));

// 0. Listar roles disponibles
router.get('/roles', async (req, res, next) => {
  try {
    const { rows } = await pool.query('SELECT id, nombre FROM roles ORDER BY id ASC');
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// 1. Listar usuarios
router.get('/usuarios', async (req, res, next) => {
  try {
    const { rows } = await pool.query(`
      SELECT u.id, u.nombre, u.correo, u.celular, u.rol_id, r.nombre AS rol, u.activo, u.creado_en
      FROM usuarios u
      LEFT JOIN roles r ON u.rol_id = r.id
      ORDER BY u.id DESC
    `);
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// 2. Crear usuario directamente (CRUD - Create)
router.post('/usuarios', async (req, res, next) => {
  try {
    const { nombre, correo, password, celular, rol_id } = req.body;
    if (!nombre || !correo || !password) {
      return res.status(400).json({ error: 'Nombre, correo y contraseña son obligatorios' });
    }
    const correoLimpio = correo.trim().toLowerCase();
    const existe = await pool.query('SELECT id FROM usuarios WHERE LOWER(correo) = $1', [correoLimpio]);
    if (existe.rows.length) {
      return res.status(409).json({ error: 'Ya existe un usuario registrado con ese correo' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const rolFinal = Number(rol_id) || 3;

    const { rows } = await pool.query(
      `
      INSERT INTO usuarios (nombre, correo, password_hash, celular, rol_id, activo)
      VALUES ($1, $2, $3, $4, $5, true)
      RETURNING id, nombre, correo, celular, rol_id, activo, creado_en
      `,
      [nombre.trim(), correoLimpio, passwordHash, celular?.trim() || null, rolFinal]
    );

    res.status(201).json(rows[0]);
  } catch (err) {
    next(err);
  }
});

// 3. Generar invitación de un solo uso
router.post('/invitaciones', async (req, res, next) => {
  try {
    const { correo } = req.body;
    if (!correo) {
      return res.status(400).json({ error: 'El correo es obligatorio' });
    }
    const token = crypto.randomBytes(24).toString('hex');
    const { rows } = await pool.query(
      `
      INSERT INTO invitaciones (correo, token, usada, creada_por)
      VALUES ($1, $2, false, $3)
      RETURNING id, correo, token, usada, creada_en
      `,
      [correo.trim().toLowerCase(), token, req.usuario.id]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    next(err);
  }
});

// 4. Modificar datos de un usuario (CRUD - Update)
router.put('/usuarios/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { nombre, correo, celular, rol_id, activo, password } = req.body;

    let passwordHash = null;
    if (password && password.trim().length > 0) {
      passwordHash = await bcrypt.hash(password.trim(), 10);
    }

    const { rows } = await pool.query(
      `
      UPDATE usuarios
      SET
        nombre = COALESCE($1, nombre),
        correo = COALESCE($2, correo),
        celular = COALESCE($3, celular),
        rol_id = COALESCE($4, rol_id),
        activo = COALESCE($5, activo),
        password_hash = COALESCE($6, password_hash)
      WHERE id = $7
      RETURNING id, nombre, correo, celular, rol_id, activo, creado_en
      `,
      [
        nombre ? nombre.trim() : null,
        correo ? correo.trim().toLowerCase() : null,
        celular !== undefined ? celular.trim() : null,
        rol_id ? Number(rol_id) : null,
        typeof activo === 'boolean' ? activo : null,
        passwordHash,
        id,
      ]
    );

    if (!rows.length) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

// 5. Retirar o reactivar usuario (activo: true o false)
router.patch('/usuarios/:id/estado', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { activo } = req.body;
    if (typeof activo !== 'boolean') {
      return res.status(400).json({ error: 'El campo "activo" debe ser true o false' });
    }
    const { rows } = await pool.query(
      `
      UPDATE usuarios
      SET activo = $1
      WHERE id = $2
      RETURNING id, nombre, correo, celular, rol_id, activo
      `,
      [activo, id]
    );
    if (!rows.length) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

// 6. Eliminar usuario (CRUD - Delete)
router.delete('/usuarios/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (Number(id) === Number(req.usuario.id)) {
      return res.status(400).json({ error: 'No puedes eliminar tu propia cuenta de administrador' });
    }
    const { rows } = await pool.query('DELETE FROM usuarios WHERE id = $1 RETURNING id', [id]);
    if (!rows.length) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }
    res.json({ mensaje: 'Usuario eliminado correctamente', id: rows[0].id });
  } catch (err) {
    next(err);
  }
});

module.exports = router;