const express = require('express');
const crypto = require('crypto');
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

// Asegura que req.usuario.rol esté disponible para permitirRoles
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

// 1. Listar usuarios / estudiantes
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

// 2. Generar invitación de un solo uso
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

// 3. Modificar datos de un usuario / estudiante
router.put('/usuarios/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { nombre, celular, activo } = req.body;
    const { rows } = await pool.query(
      `
      UPDATE usuarios
      SET
        nombre = COALESCE($1, nombre),
        celular = COALESCE($2, celular),
        activo = COALESCE($3, activo)
      WHERE id = $4
      RETURNING id, nombre, correo, celular, rol_id, activo, creado_en
      `,
      [nombre ?? null, celular ?? null, activo ?? null, id]
    );
    if (!rows.length) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

// 4. Retirar o reactivar estudiante (activo: true o false)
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

module.exports = router;