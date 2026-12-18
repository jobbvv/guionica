import { useEffect, useReducer, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import BarraNavegacion from '../components/BarraNavegacion';

const initialState = {
  items: [],
  loading: false,
  saving: false,
  error: '',
  success: '',
};

const ETIQUETAS_ESTADO = {
  pendiente: { label: 'Pendiente', bg: '#e5e7eb', color: '#374151' },
  en_revision_ia: { label: 'En revisión IA', bg: '#dbeafe', color: '#1d4ed8' },
  en_revision_mentor: { label: 'En revisión Script Doctor', bg: '#fef3c7', color: '#92400e' },
  requiere_reescritura: { label: 'Requiere reescritura', bg: '#fee2e2', color: '#b91c1c' },
  aprobado: { label: 'Aprobado', bg: '#dcfce7', color: '#166534' },
};

function aulaReducer(state, action) {
  switch (action.type) {
    case 'FETCH_START':
      return { ...state, loading: true, error: '' };
    case 'FETCH_SUCCESS':
      return { ...state, loading: false, items: action.payload };
    case 'FETCH_ERROR':
      return { ...state, loading: false, error: action.payload };
    case 'SAVE_START':
      return { ...state, saving: true, error: '', success: '' };
    case 'SAVE_SUCCESS':
      return {
        ...state,
        saving: false,
        success: action.message || 'Guardado correctamente.',
        items: action.items ?? state.items,
      };
    case 'SAVE_ERROR':
      return { ...state, saving: false, error: action.payload };
    default:
      return state;
  }
}

export default function AulaPage() {
  const navigate = useNavigate();
  const [state, dispatch] = useReducer(aulaReducer, initialState);
  const [driveUrl, setDriveUrl] = useState('');
  const [etapaFiltro, setEtapaFiltro] = useState('todas');

  useEffect(() => {
    let active = true;

    async function loadData() {
      dispatch({ type: 'FETCH_START' });
      try {
        const { data } = await api.get('/documentos');
        if (active) {
          dispatch({ type: 'FETCH_SUCCESS', payload: Array.isArray(data) ? data : data.items || [] });
        }
      } catch (err) {
        if (active) {
          dispatch({ type: 'FETCH_ERROR', payload: err.response?.data?.error || err.message });
        }
      }
    }

    loadData();
    return () => {
      active = false;
    };
  }, []);

  const handleSaveLink = async (e) => {
    e.preventDefault();
    if (!driveUrl.trim()) return;

    dispatch({ type: 'SAVE_START' });
    try {
      await api.post('/documentos', { enlace_drive: driveUrl.trim() });
      setDriveUrl('');
      const { data } = await api.get('/documentos');
      dispatch({
        type: 'SAVE_SUCCESS',
        message: 'Enlace de Google Drive vinculado correctamente.',
        items: Array.isArray(data) ? data : data.items || [],
      });
    } catch (err) {
      dispatch({ type: 'SAVE_ERROR', payload: err.response?.data?.error || err.message });
    }
  };

  const documentosFiltrados =
    etapaFiltro === 'todas'
      ? state.items
      : state.items.filter((doc) => String(doc.etapa_numero) === etapaFiltro);

  return (
    <div>
      <BarraNavegacion />

      <main className="page-container">
        <section className="card">
          <div className="card-header">
            <h2 className="card-title">Vincular cuaderno de escritura (Google Docs)</h2>
          </div>

          <form onSubmit={handleSaveLink} style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <input
              className="input"
              type="url"
              value={driveUrl}
              onChange={(e) => setDriveUrl(e.target.value)}
              placeholder="https://docs.google.com/document/d/..."
              style={{ flex: 1, minWidth: 260 }}
            />
            <button type="submit" className="btn btn-primary" disabled={state.saving}>
              {state.saving ? 'Vinculando...' : 'Vincular documento'}
            </button>
          </form>
        </section>

        {state.error && <div className="alert alert-error">{state.error}</div>}
        {state.success && <div className="alert alert-success">{state.success}</div>}

        <section className="card">
          <div className="card-header">
            <h2 className="card-title">Documentos constitutivos del guion ({documentosFiltrados.length})</h2>
            <select
              className="select"
              style={{ width: 'auto', minWidth: 190 }}
              value={etapaFiltro}
              onChange={(e) => setEtapaFiltro(e.target.value)}
            >
              <option value="todas">Todas las etapas</option>
              <option value="1">Etapa 1</option>
              <option value="2">Etapa 2</option>
              <option value="3">Etapa 3</option>
              <option value="4">Etapa 4</option>
            </select>
          </div>

          {state.loading ? (
            <p>Cargando documentos...</p>
          ) : (
            <div className="docs-grid">
              {documentosFiltrados.map((doc, idx) => {
                const numero = doc.documento_numero ?? doc.numero ?? idx + 1;
                const titulo = doc.documento_titulo ?? doc.titulo ?? `Documento #${numero}`;
                const estadoInfo = ETIQUETAS_ESTADO[doc.estado_flujo] || ETIQUETAS_ESTADO.pendiente;

                return (
                  <article
                    key={doc.documento_id || doc.id || idx}
                    className="doc-card"
                    style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}
                    onClick={() => navigate(`/aula/leccion/${numero}`)}
                  >
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                        {doc.etapa_titulo ? (
                          <span className="doc-etapa">
                            Etapa {doc.etapa_numero}: {doc.etapa_titulo}
                          </span>
                        ) : (
                          <span />
                        )}
                        <span
                          style={{
                            fontSize: '0.75rem',
                            fontWeight: 600,
                            padding: '2px 8px',
                            borderRadius: '999px',
                            background: estadoInfo.bg,
                            color: estadoInfo.color,
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {estadoInfo.label} · v{doc.version || 1}
                        </span>
                      </div>

                      <h3 className="doc-title">
                        {numero}. {titulo}
                      </h3>
                      {doc.reto && <p className="doc-reto">{doc.reto}</p>}
                    </div>

                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/aula/leccion/${numero}`);
                        }}
                      >
                        Abrir estación →
                      </button>

                      {doc.enlace_drive && (
                        <a
                          href={doc.enlace_drive}
                          target="_blank"
                          rel="noreferrer"
                          className="btn btn-navy btn-sm"
                          onClick={(e) => e.stopPropagation()}
                        >
                          Abrir en Drive
                        </a>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}