import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import LoginPage from './pages/LoginPage';
import AulaPage from './pages/AulaPage';
import AdminPage from './pages/AdminPage';
import ProfesorPage from './pages/ProfesorPage';
import LeccionPage from './pages/LeccionPage';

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
  return estaAutenticado(auth) ? children : <Navigate replace to="/login" />;
}

function RutaAdmin({ children }) {
  const auth = useAuth();
  if (!estaAutenticado(auth)) return <Navigate replace to="/login" />;

  const usuario = obtenerUsuario(auth);
  const rol = (usuario?.rol || '').toLowerCase();
  if (rol !== 'admin' && rol !== 'administrador' && Number(usuario?.rol_id) !== 1) {
    return <Navigate replace to="/aula" />;
  }
  return children;
}

function RutaProfesor({ children }) {
  const auth = useAuth();
  if (!estaAutenticado(auth)) return <Navigate replace to="/login" />;

  const usuario = obtenerUsuario(auth);
  const rol = (usuario?.rol || '').toLowerCase();
  const rolId = Number(usuario?.rol_id);
  const permitido =
    rolId === 1 ||
    rolId === 2 ||
    rol === 'admin' ||
    rol === 'administrador' ||
    rol === 'profesor' ||
    rol === 'script_doctor';

  if (!permitido) {
    return <Navigate replace to="/aula" />;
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
            path="/aula/leccion/:numero"
            element={
              <RutaProtegida>
                <LeccionPage />
              </RutaProtegida>
            }
          />
          <Route
            path="/profesor"
            element={
              <RutaProfesor>
                <ProfesorPage />
              </RutaProfesor>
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
          <Route path="*" element={<Navigate replace to="/login" />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}