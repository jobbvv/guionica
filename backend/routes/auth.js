const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { Pool } = require('pg');

const router = express.Router();
const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT,
});

/**
 * @swagger
 * /api/auth/invitacion:
 *   post:
 *     summary: Genera un token de invitación de un solo uso para un estudiante
 *     tags: [Autenticación y Usuarios]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - correo
 *             properties:
 *               correo:
 *                 type: string
 *                 example: estudiante@ejemplo.com
 *     responses:
 *       201:
 *         description: Invitación creada con éxito
 */
router.post('/invitacion', async (req, res) => {
  const { correo } = req.body;
  try {
    const token = crypto.randomBytes(16).toString('hex');
    const result = await pool.query(
      'INSERT INTO invitaciones (correo, token) VALUES ($1, $2) RETURNING *',
      [correo, token]
    );
    res.status(201).json({
      mensaje: 'Invitación generada correctamente',
      invitacion: result.rows[0],
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * @swagger
 * /api/auth/registro:
 *   post:
 *     summary: Registra un nuevo estudiante validando su token de invitación
 *     tags: [Autenticación y Usuarios]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - nombre
 *               - correo
 *               - celular
 *               - password
 *               - token_invitacion
 *             properties:
 *               nombre:
 *                 type: string
 *                 example: Laura Gómez
 *               correo:
 *                 type: string
 *                 example: estudiante@ejemplo.com
 *               celular:
 *                 type: string
 *                 example: "3001234567"
 *               password:
 *                 type: string
 *                 example: ClaveSegura123
 *               token_invitacion:
 *                 type: string
 *     responses:
 *       201:
 *         description: Estudiante registrado exitosamente
 *       400:
 *         description: Token de invitación inválido o ya utilizado
 */
router.post('/registro', async (req, res) => {
  const { nombre, correo, celular, password, token_invitacion } = req.body;

  try {
    // 1. Verificar que la invitación exista, corresponda al correo y no esté usada
    const invResult = await pool.query(
      'SELECT * FROM invitaciones WHERE token = $1 AND correo = $2 AND usada = FALSE',
      [token_invitacion, correo]
    );

    if (invResult.rows.length === 0) {
      return res.status(400).json({
        mensaje: 'El token de invitación no es válido, no corresponde al correo o ya fue utilizado.',
      });
    }

    // 2. Encriptar la contraseña con bcrypt
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // 3. Obtener el id del rol 'estudiante'
    const rolResult = await pool.query("SELECT id FROM roles WHERE nombre = 'estudiante'");
    const rolId = rolResult.rows[0].id;

    // 4. Guardar el usuario en PostgreSQL
    const userResult = await pool.query(
      `INSERT INTO usuarios (nombre, correo, celular, password_hash, rol_id)
       VALUES ($1, $2, $3, $4, $5) RETURNING id, nombre, correo, rol_id`,
      [nombre, correo, celular, passwordHash, rolId]
    );

    // 5. Marcar la invitación como usada
    await pool.query('UPDATE invitaciones SET usada = TRUE WHERE id = $1', [invResult.rows[0].id]);

    // 6. Generar token JWT de sesión
    const nuevoUsuario = userResult.rows[0];
    const token = jwt.sign(
      { id: nuevoUsuario.id, correo: nuevoUsuario.correo, rol: 'estudiante' },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    );

    res.status(201).json({
      mensaje: 'Estudiante registrado exitosamente',
      usuario: nuevoUsuario,
      token,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Inicia sesión y devuelve un token JWT
 *     tags: [Autenticación y Usuarios]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - correo
 *               - password
 *             properties:
 *               correo:
 *                 type: string
 *                 example: estudiante@ejemplo.com
 *               password:
 *                 type: string
 *                 example: ClaveSegura123
 *     responses:
 *       200:
 *         description: Inicio de sesión exitoso
 *       401:
 *         description: Credenciales incorrectas
 */
router.post('/login', async (req, res) => {
  const { correo, password } = req.body;

  try {
    const query = `
      SELECT u.id, u.nombre, u.correo, u.password_hash, r.nombre AS rol
      FROM usuarios u
      JOIN roles r ON u.rol_id = r.id
      WHERE u.correo = $1 AND u.activo = TRUE
    `;
    const result = await pool.query(query, [correo]);

    if (result.rows.length === 0) {
      return res.status(401).json({ mensaje: 'Correo o contraseña incorrectos.' });
    }

    const usuario = result.rows[0];
    const passwordValida = await bcrypt.compare(password, usuario.password_hash);

    if (!passwordValida) {
      return res.status(401).json({ mensaje: 'Correo o contraseña incorrectos.' });
    }

    const token = jwt.sign(
      { id: usuario.id, correo: usuario.correo, rol: usuario.rol },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    );

    res.json({
      mensaje: 'Inicio de sesión exitoso',
      usuario: { id: usuario.id, nombre: usuario.nombre, correo: usuario.correo, rol: usuario.rol },
      token,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;