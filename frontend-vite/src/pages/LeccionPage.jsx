import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../services/api';
import BarraNavegacion from '../components/BarraNavegacion';

function convertirEnlacePreview(url) {
  if (!url) return '';
  const limpio = url.trim();
  // Google Docs: /edit... -> /preview
  const matchDocs = limpio.match(/docs\.google\.com\/document\/d\/([a-zA-Z0-9_-]+)/);
  if (matchDocs) {
    return `https://docs.google.com/document/d/${matchDocs[1]}/preview`;
  }
  // Google Drive archivo: /view... -> /preview
  const matchDrive = limpio.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (matchDrive) {
    return `https://drive.google.com/file/d/${matchDrive[1]}/preview`;
  }
  return limpio;
}

const ETIQUETAS_ESTADO = {
  pendiente: { label: 'Pendiente', bg: '#e5e7eb', color: '#374151' },
  en_revision_ia: { label: 'En revisión IA', bg: '#dbeafe', color: '#1d4ed8' },
  en_revision_mentor: { label: 'En revisión Script Doctor', bg: '#fef3c7', color: '#92400e' },
  requiere_reescritura: { label: 'Requiere reescritura', bg: '#fee2e2', color: '#b91c1c' },
  aprobado: { label: 'Aprobado', bg: '#dcfce7', color: '#166534' },
};

export default function LeccionPage() {
  const { numero } = useParams();
  const navigate = useNavigate();

  const [leccion, setLeccion] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [pestana, setPestana] = useState('rubrica'); // 'rubrica' | 'ia' | 'mentor'

  const [enlaceInput, setEnlaceInput] = useState('');
  const [bitacoraInput, setBitacoraInput] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState('');

  const cargarLeccion = async () => {
    try {
      setCargando(true);
      setError('');
      const { data } = await api.get(`/documentos-entregas/leccion/${numero}`);
      setLeccion(data);
      setEnlaceInput(data.enlace_drive || '');
      setBitacoraInput(data.bitacora_autoral || '');
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'No se pudo cargar la lección.');
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarLeccion();
  }, [numero]);

  const guardarEntrega = async (extras = {}) => {
    if (!leccion) return;
    try {
      setGuardando(true);
      setMensaje('');
      await api.put(`/documentos-entregas/${leccion.documento_id}/entrega`, {
        enlace_drive: enlaceInput,
        bitacora_autoral: bitacoraInput,
        ...extras,
      });
      setMensaje('Guardado correctamente.');
      await cargarLeccion();
    } catch (err) {
      setMensaje(err.response?.data?.error || err.message || 'Error al guardar.');
    } finally {
      setGuardando(false);
    }
  };

  if (cargando) {
    return (
      <div>
        <BarraNavegacion />
        <div style={{ padding: '2rem' }}>Cargando estación de trabajo...</div>
      </div>
    );
  }

  if (error || !leccion) {
    return (
      <div>
        <BarraNavegacion />
        <div style={{ padding: '2rem' }}>
          <p style={{ color: '#b91c1c' }}>{error || 'Lección no encontrada.'}</p>
          <button onClick={() => navigate('/aula')}>← Volver al mapa</button>
        </div>
      </div>
    );
  }

  const estadoInfo = ETIQUETAS_ESTADO[leccion.estado_flujo] || ETIQUETAS_ESTADO.pendiente;
  const previewUrl = convertirEnlacePreview(leccion.enlace_drive);
  const rubricaFondo = (leccion.rubrica || []).filter((r) => r.eje === 'fondo');
  const rubricaForma = (leccion.rubrica || []).filter((r) => r.eje === 'forma');

  return (
    <div>
      <BarraNavegacion />
      <div style={{ padding: '1rem 1.5rem', maxWidth: '1600px', margin: '0 auto' }}>
        {/* Barra superior */}
        <header
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '1rem',
            marginBottom: '1rem',
            paddingBottom: '0.75rem',
            borderBottom: '1px solid #e5e7eb',
          }}
        >
          <div>
            <button
              onClick={() => navigate('/aula')}
              style={{
                background: 'none',
                border: 'none',
                color: '#2563eb',
                cursor: 'pointer',
                padding: 0,
                marginBottom: '0.25rem',
                fontSize: '0.9rem',
              }}
            >
              ← Volver al mapa de 30 lecciones
            </button>
            <h1 style={{ margin: 0, fontSize: '1.35rem' }}>
              Lección {leccion.documento_numero}: {leccion.documento_titulo}
            </h1>
            <span style={{ fontSize: '0.85rem', color: '#6b7280' }}>
              Etapa {leccion.etapa_numero}: {leccion.etapa_titulo}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <span
              style={{
                padding: '0.25rem 0.6rem',
                borderRadius: '6px',
                background: '#f3f4f6',
                fontSize: '0.85rem',
                fontWeight: 600,
              }}
            >
              v{leccion.version || 1}
            </span>
            <span
              style={{
                padding: '0.25rem 0.7rem',
                borderRadius: '999px',
                background: estadoInfo.bg,
                color: estadoInfo.color,
                fontSize: '0.85rem',
                fontWeight: 600,
              }}
            >
              {estadoInfo.label}
            </span>
          </div>
        </header>

        {/* Diseño dividido en 2 columnas */}
        <div style={{ display: 'grid', gridTemplateColumns: '60% 1fr', gap: '1.25rem', alignItems: 'start' }}>
          {/* Columna Izquierda: El Texto */}
          <section
            style={{
              border: '1px solid #e5e7eb',
              borderRadius: '10px',
              padding: '1rem',
              background: '#fff',
            }}
          >
            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.75rem' }}>
              <input
                type="url"
                value={enlaceInput}
                onChange={(e) => setEnlaceInput(e.target.value)}
                placeholder="Pega aquí el enlace de Google Docs o Drive de esta lección..."
                style={{
                  flex: 1,
                  padding: '0.5rem 0.75rem',
                  border: '1px solid #d1d5db',
                  borderRadius: '6px',
                }}
              />
              <button
                onClick={() => guardarEntrega()}
                disabled={guardando}
                style={{
                  padding: '0.5rem 1rem',
                  background: '#111827',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                }}
              >
                {guardando ? 'Guardando...' : 'Guardar enlace'}
              </button>
            </div>

            {mensaje && (
              <p style={{ fontSize: '0.85rem', color: '#059669', margin: '0 0 0.5rem 0' }}>{mensaje}</p>
            )}

            {previewUrl ? (
              <iframe
                src={previewUrl}
                title={`Documento Lección ${leccion.documento_numero}`}
                style={{
                  width: '100%',
                  height: '76vh',
                  border: '1px solid #e5e7eb',
                  borderRadius: '6px',
                }}
              />
            ) : (
              <div
                style={{
                  height: '50vh',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  alignItems: 'center',
                  background: '#f9fafb',
                  border: '1px dashed #d1d5db',
                  borderRadius: '6px',
                  color: '#6b7280',
                  padding: '2rem',
                  textAlign: 'center',
                }}
              >
                <p style={{ margin: '0 0 0.5rem 0', fontWeight: 600 }}>Aún no hay documento enlazado</p>
                <p style={{ margin: 0, fontSize: '0.9rem' }}>
                  Pega arriba el enlace de Google Docs o Drive con permiso de lectura para visualizar aquí tu texto (desde 1 hasta 90+ páginas).
                </p>
              </div>
            )}
          </section>

          {/* Columna Derecha: Panel Pedagógico en 3 pestañas */}
          <aside
            style={{
              border: '1px solid #e5e7eb',
              borderRadius: '10px',
              background: '#fff',
              overflow: 'hidden',
            }}
          >
            {/* Botones de pestañas */}
            <div style={{ display: 'flex', borderBottom: '1px solid #e5e7eb', background: '#f9fafb' }}>
              {[
                { id: 'rubrica', label: 'Rúbrica' },
                { id: 'ia', label: 'Agentes IA + Bitácora' },
                { id: 'mentor', label: 'Script Doctor' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setPestana(tab.id)}
                  style={{
                    flex: 1,
                    padding: '0.75rem 0.5rem',
                    border: 'none',
                    borderBottom: pestana === tab.id ? '2px solid #2563eb' : '2px solid transparent',
                    background: pestana === tab.id ? '#fff' : 'transparent',
                    fontWeight: pestana === tab.id ? 600 : 400,
                    cursor: 'pointer',
                    fontSize: '0.9rem',
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div style={{ padding: '1rem', maxHeight: '76vh', overflowY: 'auto' }}>
              {/* Pestaña 1: Rúbrica Fondo y Forma */}
              {pestana === 'rubrica' && (
                <div>
                  <p style={{ fontSize: '0.85rem', color: '#4b5563', marginTop: 0 }}>
                    <strong>Reto:</strong> {leccion.reto || 'Desarrolla los criterios de esta lección.'}
                  </p>

                  <h3 style={{ fontSize: '0.95rem', marginBottom: '0.5rem' }}>Fondo (Dramático / Causal)</h3>
                  {rubricaFondo.length === 0 ? (
                    <p style={{ fontSize: '0.85rem', color: '#6b7280' }}>Sin ítems cargados aún.</p>
                  ) : (
                    <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 1rem 0' }}>
                      {rubricaFondo.map((item) => (
                        <li
                          key={item.rubrica_item_id}
                          style={{
                            padding: '0.6rem',
                            marginBottom: '0.5rem',
                            borderRadius: '6px',
                            border: '1px solid #e5e7eb',
                            background:
                              item.aprobado_final === true || item.aprobado_ia === true
                                ? '#f0fdf4'
                                : item.aprobado_final === false || item.aprobado_ia === false
                                ? '#fef2f2'
                                : '#f9fafb',
                          }}
                        >
                          <div style={{ fontSize: '0.88rem', fontWeight: 500 }}>
                            {item.orden}. {item.descripcion}
                          </div>
                          {item.justificacion_ia && (
                            <div style={{ fontSize: '0.8rem', color: '#4b5563', marginTop: '0.25rem' }}>
                              <em>IA:</em> {item.justificacion_ia}
                            </div>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}

                  <h3 style={{ fontSize: '0.95rem', marginBottom: '0.5rem' }}>Forma (Visual / Formato)</h3>
                  {rubricaForma.length === 0 ? (
                    <p style={{ fontSize: '0.85rem', color: '#6b7280' }}>Sin ítems cargados aún.</p>
                  ) : (
                    <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                      {rubricaForma.map((item) => (
                        <li
                          key={item.rubrica_item_id}
                          style={{
                            padding: '0.6rem',
                            marginBottom: '0.5rem',
                            borderRadius: '6px',
                            border: '1px solid #e5e7eb',
                            background:
                              item.aprobado_final === true || item.aprobado_ia === true
                                ? '#f0fdf4'
                                : item.aprobado_final === false || item.aprobado_ia === false
                                ? '#fef2f2'
                                : '#f9fafb',
                          }}
                        >
                          <div style={{ fontSize: '0.88rem', fontWeight: 500 }}>
                            {item.orden}. {item.descripcion}
                          </div>
                          {item.justificacion_ia && (
                            <div style={{ fontSize: '0.8rem', color: '#4b5563', marginTop: '0.25rem' }}>
                              <em>IA:</em> {item.justificacion_ia}
                            </div>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {/* Pestaña 2: Agentes IA + Bitácora Autoral */}
              {pestana === 'ia' && (
                <div>
                  <div
                    style={{
                      padding: '0.75rem',
                      background: '#eff6ff',
                      borderRadius: '6px',
                      marginBottom: '1rem',
                    }}
                  >
                    <p style={{ margin: '0 0 0.5rem 0', fontSize: '0.88rem', color: '#1e3a8a' }}>
                      La IA evalúa la estructura, lógica causal y escritura visual según la rúbrica, sin reescribir tu obra.
                    </p>
                    <button
                      disabled
                      style={{
                        padding: '0.45rem 0.9rem',
                        background: '#2563eb',
                        color: '#fff',
                        border: 'none',
                        borderRadius: '6px',
                        opacity: 0.65,
                        cursor: 'not-allowed',
                      }}
                    >
                      Analizar con IA (Próximo paso: Gemini)
                    </button>
                  </div>

                  {leccion.comentario_prioridad_ia && (
                    <div style={{ marginBottom: '1rem', fontSize: '0.88rem' }}>
                      <strong>Comentario de prioridad (IA):</strong>
                      <p style={{ margin: '0.25rem 0 0 0', color: '#374151' }}>
                        {leccion.comentario_prioridad_ia}
                      </p>
                    </div>
                  )}

                  <label style={{ display: 'block', fontWeight: 600, fontSize: '0.9rem', marginBottom: '0.35rem' }}>
                    Bitácora Autoral
                  </label>
                  <p style={{ margin: '0 0 0.5rem 0', fontSize: '0.8rem', color: '#6b7280' }}>
                    Registra qué sugerencias aceptas, cuáles rechazas y por qué.
                  </p>
                  <textarea
                    rows={6}
                    value={bitacoraInput}
                    onChange={(e) => setBitacoraInput(e.target.value)}
                    placeholder="Escribe aquí tus decisiones de reescritura..."
                    style={{
                      width: '100%',
                      padding: '0.6rem',
                      border: '1px solid #d1d5db',
                      borderRadius: '6px',
                      boxSizing: 'border-box',
                      marginBottom: '0.5rem',
                    }}
                  />
                  <button
                    onClick={() => guardarEntrega()}
                    disabled={guardando}
                    style={{
                      padding: '0.45rem 0.9rem',
                      background: '#111827',
                      color: '#fff',
                      border: 'none',
                      borderRadius: '6px',
                      cursor: 'pointer',
                    }}
                  >
                    Guardar bitácora
                  </button>
                </div>
              )}

              {/* Pestaña 3: Script Doctor */}
              {pestana === 'mentor' && (
                <div>
                  {leccion.plan_modalidad === 'ia_solo' ? (
                    <div style={{ padding: '0.9rem', background: '#f9fafb', borderRadius: '6px', fontSize: '0.9rem', color: '#4b5563' }}>
                      Tu plan actual es <strong>Solo IA</strong>. Para acceder a sesiones y Ficha de Mentoría con un Script Doctor humano, puedes solicitar el cambio a la modalidad <strong>IA + Mentoría</strong>.
                    </div>
                  ) : (
                    <div>
                      <h3 style={{ fontSize: '0.95rem', marginTop: 0 }}>Ficha de Mentoría</h3>
                      {leccion.ficha_mentoria ? (
                        <p style={{ fontSize: '0.9rem', whiteSpace: 'pre-wrap', color: '#1f2937' }}>
                          {leccion.ficha_mentoria}
                        </p>
                      ) : (
                        <p style={{ fontSize: '0.88rem', color: '#6b7280' }}>
                          Aún no hay comentarios de mentoría registrados para esta entrega.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}