require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
const swaggerUi = require('swagger-ui-express');
const swaggerJsdoc = require('swagger-jsdoc');

const authRoutes = require('./routes/auth');
const errorHandler = require('./middleware/errorHandler');
const app = express();
app.use(cors());
app.use(express.json());

const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT,
});

const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'API REST - Guiónica (Actorador)',
      version: '1.0.0',
      description: 'Documentación oficial de endpoints para el acompañamiento de escritura de guion cinematográfico.',
    },
    servers: [
      {
        url: 'http://localhost:3000',
        description: 'Servidor local de desarrollo',
      },
    ],
  },
 apis: ['./index.js', './routes/auth.js'],
};

const swaggerDocs = swaggerJsdoc(swaggerOptions);
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocs));

// Rutas de autenticación e invitaciones
app.use('/api/auth', authRoutes);

/**
 * @swagger
 * /api/health:
 *   get:
 *     summary: Verifica el estado del servidor y la conexión con PostgreSQL
 *     tags: [Sistema]
 *     responses:
 *       200:
 *         description: Servidor y base de datos operativos
 */
app.get('/api/health', async (req, res) => {
  try {
    const result = await pool.query('SELECT NOW()');
    res.json({
      estado: 'OK',
      mensaje: 'Servidor Guiónica conectado a PostgreSQL',
      hora_bd: result.rows[0].now,
    });
  } catch (error) {
    res.status(500).json({
      estado: 'ERROR',
      mensaje: 'No se pudo conectar a PostgreSQL. Revisa tu contraseña en .env',
      detalle: error.message,
    });
  }
});
const adminRoutes = require('./routes/admin');
app.use('/api/admin', adminRoutes);
const documentosRoutes = require('./routes/documentos');
app.use('/api/documentos-entregas', documentosRoutes);
/**
 * @swagger
 * /api/etapas:
 *   get:
 *     summary: Obtiene las 4 etapas formativas del curso
 *     tags: [Estructura Académica]
 *     responses:
 *       200:
 *         description: Lista de etapas ordenadas
 */
app.get('/api/etapas', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM etapas ORDER BY numero ASC');
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * @swagger
 * /api/documentos:
 *   get:
 *     summary: Obtiene los 30 documentos constitutivos del guion con su etapa correspondiente
 *     tags: [Estructura Académica]
 *     responses:
 *       200:
 *         description: Lista de los 30 documentos del plan formativo
 */
app.get('/api/documentos', async (req, res) => {
  try {
    const query = `
      SELECT d.id, d.numero, d.titulo, d.reto,
             e.numero AS etapa_numero, e.titulo AS etapa_titulo
      FROM documentos d
      JOIN etapas e ON d.etapa_id = e.id
      ORDER BY d.numero ASC
    `;
    const result = await pool.query(query);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {


  console.log(`Servidor Guiónica corriendo en http://localhost:${PORT}`);
  console.log(`Documentación Swagger disponible en http://localhost:${PORT}/api-docs`);
});
app.use((err, req, res, next) => {
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ mensaje: 'El cuerpo de la petición no es un JSON válido.' });
  }
  next(err);
});