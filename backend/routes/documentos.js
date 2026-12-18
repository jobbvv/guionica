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

// 1. Listar los 30 documentos con etapa y estado/enlace del estudiante actual (o ?estudiante_id=)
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
        COALESCE(en.version, 1) AS version,
        COALESCE(en.estado_flujo, 'pendiente') AS estado_flujo,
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

// 2. Obtener toda la estación de trabajo de una lección individual (/api/documentos/leccion/:numero)
router.get('/leccion/:numero', async (req, res, next) => {
  try {
    const { numero } = req.params;
    const estudianteId = req.query.estudiante_id || req.usuario.id;

    const docQuery = await pool.query(
      `
      SELECT
        d.id AS documento_id,
        d.numero AS documento_numero,
        d.titulo AS documento_titulo,
        d.reto,
        e.numero AS etapa_numero,
        e.titulo AS etapa_titulo,
        en.id AS entrega_id,
        en.enlace_drive,
        COALESCE(en.abierto_revision, false) AS abierto_revision,
        COALESCE(en.version, 1) AS version,
        COALESCE(en.estado_flujo, 'pendiente') AS estado_flujo,
        en.bitacora_autoral,
        en.comentario_prioridad_ia,
        en.ficha_mentoria,
        en.actualizado_en
      FROM documentos d
      LEFT JOIN etapas e ON d.etapa_id = e.id
      LEFT JOIN entregas en
        ON en.documento_id = d.id AND en.estudiante_id = $1
      WHERE d.numero = $2
      LIMIT 1
      `,
      [estudianteId, numero]
    );

    if (docQuery.rows.length === 0) {
      return res.status(404).json({ error: `Lección ${numero} no encontrada.` });
    }

    const leccion = docQuery.rows[0];

    // Traer ítems de rúbrica (Fondo y Forma) junto con su evaluación si existe entrega
    const rubricaQuery = await pool.query(
      `
      SELECT
        ri.id AS rubrica_item_id,
        ri.orden,
        ri.eje,
        ri.descripcion,
        ri.es_prioridad,
        ev.aprobado_ia,
        ev.justificacion_ia,
        ev.aprobado_final,
        ev.nota_mentor
      FROM rubrica_items ri
      LEFT JOIN entrega_evaluaciones ev
        ON ev.rubrica_item_id = ri.id AND ev.entrega_id = $1
      WHERE ri.documento_id = $2
      ORDER BY ri.orden ASC
      `,
      [leccion.entrega_id || null, leccion.documento_id]
    );

    // Traer modalidad del estudiante (ia_solo vs ia_mentoria)
    const userQuery = await pool.query(
      'SELECT plan_modalidad FROM usuarios WHERE id = $1 LIMIT 1',
      [estudianteId]
    );

    res.json({
      ...leccion,
      plan_modalidad: userQuery.rows[0]?.plan_modalidad || 'ia_mentoria',
      rubrica: rubricaQuery.rows,
    });
  } catch (err) {
    next(err);
  }
});

// 3. Guardar, actualizar o limpiar enlace de Google Drive, estado y bitácora del estudiante
router.put('/:documentoId/entrega', async (req, res, next) => {
  try {
    const { documentoId } = req.params;
    const estudianteId = req.body.estudiante_id || req.usuario.id;
    const { enlace_drive, abierto_revision, bitacora_autoral, estado_flujo, incrementar_version } = req.body;

    let enlaceLimpio = null;
    if (enlace_drive !== undefined && enlace_drive !== null && String(enlace_drive).trim() !== '') {
      enlaceLimpio = String(enlace_drive).trim();
      if (!/^https?:\/\//i.test(enlaceLimpio)) {
        return res.status(400).json({ error: 'El enlace de Google Drive debe iniciar con http:// o https://' });
      }
    }

    const existente = await pool.query(
      'SELECT * FROM entregas WHERE estudiante_id = $1 AND documento_id = $2',
      [estudianteId, documentoId]
    );

    if (existente.rows.length > 0) {
      const actual = existente.rows[0];
      const nuevoEnlace = enlace_drive === undefined ? actual.enlace_drive : enlaceLimpio;
      const nuevoEstado =
        typeof abierto_revision === 'boolean' ? abierto_revision : Boolean(actual.abierto_revision);
      const nuevaBitacora =
        bitacora_autoral === undefined ? actual.bitacora_autoral : bitacora_autoral;
      const nuevoFlujo = estado_flujo === undefined ? actual.estado_flujo : estado_flujo;
      const nuevaVersion = incrementar_version ? (actual.version || 1) + 1 : actual.version || 1;

      const { rows } = await pool.query(
        `
        UPDATE entregas
        SET
          enlace_drive = $1,
          abierto_revision = $2,
          bitacora_autoral = $3,
          estado_flujo = $4,
          version = $5,
          actualizado_en = NOW()
        WHERE id = $6
        RETURNING *
        `,
        [nuevoEnlace, nuevoEstado, nuevaBitacora, nuevoFlujo, nuevaVersion, actual.id]
      );
      return res.json(rows[0]);
    } else {
      const nuevoEstado = typeof abierto_revision === 'boolean' ? abierto_revision : false;
      const nuevoFlujo = estado_flujo || (enlaceLimpio ? 'en_revision_ia' : 'pendiente');

      const { rows } = await pool.query(
        `
        INSERT INTO entregas
          (estudiante_id, documento_id, enlace_drive, abierto_revision, bitacora_autoral, estado_flujo, version, actualizado_en)
        VALUES ($1, $2, $3, $4, $5, $6, 1, NOW())
        RETURNING *
        `,
        [estudianteId, documentoId, enlaceLimpio, nuevoEstado, bitacora_autoral || null, nuevoFlujo]
      );
      return res.status(201).json(rows[0]);
    }
  } catch (err) {
    next(err);
  }
});

// 4. Guardar Ficha de Mentoría y dictamen del Script Doctor (uso de Profesor/Admin)
router.put('/:documentoId/mentoria', async (req, res, next) => {
  try {
    const { documentoId } = req.params;
    const { estudiante_id, ficha_mentoria, estado_flujo } = req.body;

    if (!estudiante_id) {
      return res.status(400).json({ error: 'Se requiere estudiante_id.' });
    }

    const { rows } = await pool.query(
      `
      UPDATE entregas
      SET
        ficha_mentoria = COALESCE($1, ficha_mentoria),
        estado_flujo = COALESCE($2, estado_flujo),
        actualizado_en = NOW()
      WHERE estudiante_id = $3 AND documento_id = $4
      RETURNING *
      `,
      [ficha_mentoria, estado_flujo, estudiante_id, documentoId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Entrega no encontrada para este estudiante y lección.' });
    }

    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

module.exports = router;