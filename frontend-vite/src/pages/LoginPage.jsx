import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const { data } = await api.post('/auth/login', {
        correo: email.trim().toLowerCase(),
        password,
      });

      const usuario = data.usuario || { correo: email, rol: 'estudiante' };
      login(usuario, data.token || '');

      const rolNormalizado = (usuario.rol || '').toLowerCase();
      if (rolNormalizado === 'admin' || rolNormalizado === 'administrador') {
        navigate('/admin');
      } else {
        navigate('/aula');
      }
    } catch (err) {
      const mensaje =
        err.response?.data?.mensaje ||
        err.response?.data?.error ||
        err.message ||
        'No se pudo iniciar sesión';
      setError(mensaje);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-shell">
      <main className="login-card">
        <div className="login-header">
          <img
            src="https://guionica.com/wp-content/uploads/2026/12/LOGO-ACTORADOR-transp-1.png"
            alt="Actorador Guiónica"
            onError={(e) => { e.currentTarget.style.display = 'none'; }}
          />
          <h1>Guiónica</h1>
          <p>Inicia sesión para acceder a tu mesa escritural.</p>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 16 }}>
          <div className="form-group">
            <label htmlFor="correo">Correo electrónico</label>
            <input
              id="correo"
              className="input"
              type="email"
              required
              placeholder="tu@correo.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Contraseña</label>
            <input
              id="password"
              className="input"
              type="password"
              required
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {error && <div className="alert alert-error" style={{ marginBottom: 0 }}>{error}</div>}

          <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: '100%', padding: '12px' }}>
            {loading ? 'Ingresando...' : 'Entrar a Guiónica'}
          </button>
        </form>
      </main>
    </div>
  );
}