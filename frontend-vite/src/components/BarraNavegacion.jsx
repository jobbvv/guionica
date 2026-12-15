import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function BarraNavegacion() {
  const navigate = useNavigate();
  const location = useLocation();
  const auth = useAuth();

  const usuario = (() => {
    if (auth?.usuario) return auth.usuario;
    if (auth?.user) return auth.user;
    try {
      const raw = localStorage.getItem('usuario') || localStorage.getItem('guionica_user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  })();

  const rolId = Number(usuario?.rol_id);
  const rolTexto = (usuario?.rol || '').toLowerCase();
  const esAdmin = rolId === 1 || rolTexto === 'admin' || rolTexto === 'administrador';

  const cerrarSesion = () => {
    if (auth?.logout) {
      auth.logout();
    } else if (auth?.cerrarSesion) {
      auth.cerrarSesion();
    } else {
      localStorage.removeItem('token');
      localStorage.removeItem('guionica_token');
      localStorage.removeItem('usuario');
      localStorage.removeItem('guionica_user');
    }
    navigate('/login');
  };

  const estiloBotonVista = (ruta) => {
    const activo = location.pathname === ruta;
    return {
      padding: '6px 12px',
      borderRadius: '6px',
      border: activo ? '1px solid #F26522' : '1px solid rgba(255,255,255,0.25)',
      backgroundColor: activo ? '#F26522' : 'transparent',
      color: '#FFFFFF',
      fontWeight: activo ? '700' : '500',
      fontSize: '0.85rem',
      cursor: 'pointer',
    };
  };

  return (
    <header
      style={{
        backgroundColor: '#0A1630',
        color: '#FFFFFF',
        padding: '12px 24px',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px',
        borderBottom: '3px solid #F26522',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <strong style={{ fontSize: '1.15rem', letterSpacing: '0.5px' }}>GUIÓNICA</strong>
        <span style={{ fontSize: '0.8rem', opacity: 0.8 }}>| Mesa de Escritores · Actorador</span>
      </div>

      {esAdmin && (
        <nav style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button type="button" style={estiloBotonVista('/admin')} onClick={() => navigate('/admin')}>
            Vista Admin
          </button>
          <button type="button" style={estiloBotonVista('/profesor')} onClick={() => navigate('/profesor')}>
            Vista Profesor
          </button>
          <button type="button" style={estiloBotonVista('/aula')} onClick={() => navigate('/aula')}>
            Vista Estudiante
          </button>
        </nav>
      )}

      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '0.85rem' }}>
        <span>
          {usuario?.nombre || 'Usuario'} ({esAdmin ? 'Admin' : rolId === 2 ? 'Script Doctor' : 'Estudiante'})
        </span>
        <button
          type="button"
          onClick={cerrarSesion}
          style={{
            padding: '6px 12px',
            borderRadius: '6px',
            border: 'none',
            backgroundColor: '#1E2D4D',
            color: '#FFFFFF',
            cursor: 'pointer',
            fontSize: '0.8rem',
          }}
        >
          Salir
        </button>
      </div>
    </header>
  );
}