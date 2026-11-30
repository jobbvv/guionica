const express = require('express');
const { Pool } = require('pg');
const router = express.Router();

const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: Number(process.env.DB_PORT) || 5432,
});

const { verificarToken } = require('../middleware/authMiddleware');

router.use(verificarToken);

// Listar documentos con etapa y estado/enlace del estudiante actual (o ?estudiante_id=)
router.get('/', async (req, res, next) => {
  try {
    const estudianteId = req.query.estudiante_id || req.usuario.id;

    const { rows } = await pool.query(
      `
      SELECT
        d.id AS documento_id,
        d.etapa_id,
        e.numero AS etapa_numero,
        e.titulo AS etapa_titulo,
        d.numero AS documento_numero,
        d.titulo AS documento_titulo,
        d.reto,
        en.id AS entrega_id,
        en.enlace_drive,
        COALESCE(en.abierto_revision, false) AS abierto_revision,
        en.actualizado_en
      FROM documentos d
      LEFT JOIN etapas e ON d.etapa_id = e.id
      LEFT JOIN entregas en
        ON en.documento_id = d.id AND en.estudiante_id = $1
      ORDER BY e.numero ASC NULLS LAST, d.numero ASC NULLS LAST, d.id ASC
      `,
      [estudianteId]
    );

    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// Guardar, actualizar o limpiar enlace de Google Drive y estado abierto_revision
router.put('/:documentoId/entrega', async (req, res, next) => {
  try {
    const { documentoId } = req.params;
    const estudianteId = req.body.estudiante_id || req.usuario.id;
    const { enlace_drive, abierto_revision } = req.body;

    let enlaceLimpio = null;
    if (enlace_drive !== undefined && enlace_drive !== null && String(enlace_drive).trim() !== '') {
      enlaceLimpio = String(enlace_drive).trim();
      if (!/^https?:\/\//i.test(enlaceLimpio)) {
        return res.status(400).json({ error: 'El enlace de Google Drive debe iniciar con http:// o https://' });
      }
    }

    const existente = await pool.query(
      'SELECT id, enlace_drive, abierto_revision FROM entregas WHERE estudiante_id = $1 AND documento_id = $2',
      [estudianteId, documentoId]
    );

    if (existente.rows.length > 0) {
      const actual = existente.rows[0];
      const nuevoEnlace = enlace_drive === undefined ? actual.enlace_drive : enlaceLimpio;
      const nuevoEstado =
        typeof abierto_revision === 'boolean' ? abierto_revision : Boolean(actual.abierto_revision);

      const { rows } = await pool.query(
        `
        UPDATE entregas
        SET enlace_drive = $1, abierto_revision = $2, actualizado_en = NOW()
        WHERE id = $3
        RETURNING *
        `,
        [nuevoEnlace, nuevoEstado, actual.id]
      );
      return res.json(rows[0]);
    } else {
      const nuevoEstado = typeof abierto_revision === 'boolean' ? abierto_revision : false;
      const { rows } = await pool.query(
        `
        INSERT INTO entregas (estudiante_id, documento_id, enlace_drive, abierto_revision, actualizado_en)
        VALUES ($1, $2, $3, $4, NOW())
        RETURNING *
        `,
        [estudianteId, documentoId, enlaceLimpio, nuevoEstado]
      );
      return res.status(201).json(rows[0]);
    }
  } catch (err) {
    next(err);
  }
});

module.exports = router;