import { useEffect, useReducer, useState } from 'react';
import api from '../services/api';
import BarraNavegacion from '../components/BarraNavegacion';

const initialState = {
  items: [],
  loading: false,
  saving: false,
  error: '',
  success: '',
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
              {documentosFiltrados.map((doc, idx) => (
                <article key={doc.id || idx} className="doc-card">
                  <div>
                    {doc.etapa_titulo && (
                      <span className="doc-etapa">
                        Etapa {doc.etapa_numero}: {doc.etapa_titulo}
                      </span>
                    )}
                    <h3 className="doc-title">
                      {doc.numero ? `${doc.numero}. ` : ''}
                      {doc.titulo || `Documento #${idx + 1}`}
                    </h3>
                    {doc.reto && <p className="doc-reto">{doc.reto}</p>}
                  </div>

                  {doc.enlace_drive && (
                    <div>
                      <a
                        href={doc.enlace_drive}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-navy btn-sm"
                      >
                        Abrir en Google Drive
                      </a>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}