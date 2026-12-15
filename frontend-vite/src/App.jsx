import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import LoginPage from './pages/LoginPage';
import AulaPage from './pages/AulaPage';
import AdminPage from './pages/AdminPage';

function estaAutenticado(auth) {
  return Boolean(
    auth?.autenticado ||
      auth?.isAuthenticated ||
      auth?.token ||
      auth?.usuario ||
      auth?.user ||
      localStorage.getItem('token') ||
      localStorage.getItem('guionica_token')
  );
}

function obtenerUsuario(auth) {
  if (auth?.usuario) return auth.usuario;
  if (auth?.user) return auth.user;
  try {
    const raw = localStorage.getItem('usuario') || localStorage.getItem('guionica_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function RutaProtegida({ children }) {
  const auth = useAuth();
  return estaAutenticado(auth) ? children : <Navigate to="/login" replace />;
}

function RutaAdmin({ children }) {
  const auth = useAuth();
  if (!estaAutenticado(auth)) return <Navigate to="/login" replace />;

  const usuario = obtenerUsuario(auth);
  const rol = (usuario?.rol || '').toLowerCase();
  if (rol !== 'admin' && rol !== 'administrador' && Number(usuario?.rol_id) !== 1) {
    return <Navigate to="/aula" replace />;
  }
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/aula"
            element={
              <RutaProtegida>
                <AulaPage />
              </RutaProtegida>
            }
          />
          <Route
            path="/admin"
            element={
              <RutaAdmin>
                <AdminPage />
              </RutaAdmin>
            }
          />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}