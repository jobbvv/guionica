import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import LoginPage from './pages/LoginPage';
import AulaPage from './pages/AulaPage';

function PrivateRoute({ children }) {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? children : <Navigate to="/login" replace />;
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
              <PrivateRoute>
                <AulaPage />
              </PrivateRoute>
            }
          />
          <Route path="*" element={<Navigate to="/aula" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}