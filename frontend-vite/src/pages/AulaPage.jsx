import { useEffect, useReducer, useState } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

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
  const { user, logout } = useAuth();
  const [state, dispatch] = useReducer(aulaReducer, initialState);
  const [driveUrl, setDriveUrl] = useState('');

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
          dispatch({ type: 'FETCH_ERROR', payload: err.message });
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
        message: 'Enlace de Google Drive guardado.',
        items: Array.isArray(data) ? data : data.items || [],
      });
    } catch (err) {
      dispatch({ type: 'SAVE_ERROR', payload: err.message });
    }
  };

  return (
    <main style={{ maxWidth: 820, margin: '32px auto', padding: 24, fontFamily: 'system-ui, sans-serif' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h1 style={{ margin: 0 }}>Aula Guiónica</h1>
          <p style={{ margin: '4px 0 0', color: '#555' }}>
            Usuario: <strong>{user?.nombre || user?.email || 'Invitado'}</strong> ({user?.rol || 'estudiante'})
          </p>
        </div>
        <button onClick={logout} style={{ padding: '8px 14px', cursor: 'pointer' }}>
          Cerrar sesión
        </button>
      </header>

      <form onSubmit={handleSaveLink} style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
        <input
          type="url"
          value={driveUrl}
          onChange={(e) => setDriveUrl(e.target.value)}
          placeholder="https://docs.google.com/document/d/..."
          style={{ flex: 1, padding: 10, border: '1px solid #ccc', borderRadius: 6 }}
        />
        <button type="submit" disabled={state.saving} style={{ padding: '10px 18px', cursor: 'pointer' }}>
          {state.saving ? 'Guardando...' : 'Vincular documento'}
        </button>
      </form>

      {state.loading && <p>Cargando documentos...</p>}
      {state.error && <p style={{ color: '#b91c1c' }}>{state.error}</p>}
      {state.success && <p style={{ color: '#15803d' }}>{state.success}</p>}

      <section style={{ display: 'grid', gap: 12 }}>
        {state.items.map((doc, idx) => (
          <article key={doc.id || idx} style={{ padding: 16, border: '1px solid #e5e7eb', borderRadius: 8 }}>
            <strong>{doc.titulo || `Documento #${idx + 1}`}</strong>
            {doc.enlace_drive && (
              <p style={{ margin: '6px 0 0' }}>
                <a href={doc.enlace_drive} target="_blank" rel="noreferrer">
                  Abrir en Google Drive
                </a>
              </p>
            )}
          </article>
        ))}
      </section>
    </main>
  );
}