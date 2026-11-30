function errorHandler(err, req, res, next) {
  console.error('[Error API]:', err.message);

  if (err.code === '23505') {
    return res.status(409).json({ error: 'El registro ya existe en la base de datos' });
  }
  if (err.code === '22P02') {
    return res.status(400).json({ error: 'Formato de identificador o dato inválido' });
  }

  const status = err.status || 500;
  res.status(status).json({
    error: status === 500 ? 'Error interno del servidor' : err.message,
  });
}

module.exports = errorHandler;