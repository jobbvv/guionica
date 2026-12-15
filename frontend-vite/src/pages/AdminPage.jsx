import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function AdminPage() {
  const auth = useAuth();
  const usuarioActual = auth.usuario || auth.user;
  const logout = auth.logout;

  const [tab, setTab] = useState('usuarios');
  const [usuarios, setUsuarios] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [editandoId, setEditandoId] = useState(null);
  const [formUser, setFormUser] = useState({
    nombre: '',
    correo: '',
    password: '',
    celular: '',
    rol_id: '3',
  });

  const [correoInvitacion, setCorreoInvitacion] = useState('');
  const [invitacionCreada, setInvitacionCreada] = useState(null);

  const cargarUsuarios = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/admin/usuarios');
      setUsuarios(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.response?.data?.error || 'Error al cargar la lista de usuarios');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarUsuarios();
  }, []);

  const limpiarFormulario = () => {
    setEditandoId(null);
    setFormUser({ nombre: '', correo: '', password: '', celular: '', rol_id: '3' });
  };

  const handleGuardarUsuario = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      if (editandoId) {
        await api.put(`/admin/usuarios/${editandoId}`, {
          nombre: formUser.nombre,
          correo: formUser.correo,
          celular: formUser.celular,
          rol_id: Number(formUser.rol_id),
          password: formUser.password || undefined,
        });
        setSuccess('Usuario actualizado correctamente.');
      } else {
        await api.post('/admin/usuarios', {
          nombre: formUser.nombre,
          correo: formUser.correo,
          password: formUser.password,
          celular: formUser.celular,
          rol_id: Number(formUser.rol_id),
        });
        setSuccess('Usuario creado correctamente.');
      }
      limpiarFormulario();
      cargarUsuarios();
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo guardar el usuario');
    }
  };

  const handleEditarClick = (u) => {
    setEditandoId(u.id);
    setFormUser({
      nombre: u.nombre || '',
      correo: u.correo || '',
      password: '',
      celular: u.celular || '',
      rol_id: String(u.rol_id || '3'),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleEstado = async (u) => {
    setError('');
    setSuccess('');
    try {
      await api.patch(`/admin/usuarios/${u.id}/estado`, { activo: !u.activo });
      setSuccess(`Usuario ${!u.activo ? 'activado' : 'retirado'} correctamente.`);
      cargarUsuarios();
    } catch (err) {
      setError(err.response?.data?.error || 'Error al cambiar el estado');
    }
  };

  const handleEliminarUsuario = async (u) => {
    if (!window.confirm(`¿Seguro que deseas eliminar permanentemente a ${u.nombre}?`)) return;
    setError('');
    setSuccess('');
    try {
      await api.delete(`/admin/usuarios/${u.id}`);
      setSuccess('Usuario eliminado.');
      cargarUsuarios();
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo eliminar el usuario');
    }
  };

  const handleCrearInvitacion = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setInvitacionCreada(null);
    try {
      const { data } = await api.post('/admin/invitaciones', { correo: correoInvitacion });
      setInvitacionCreada(data);
      setCorreoInvitacion('');
      setSuccess('Token de invitación generado.');
    } catch (err) {
      setError(err.response?.data?.error || 'Error al generar invitación');
    }
  };

  return (
    <div>
      <header className="topbar">
        <div className="topbar-brand">
          <div>
            <h1 className="topbar-title">Guiónica · Panel de Administración</h1>
            <p className="topbar-subtitle">
              Conectado como <strong>{usuarioActual?.nombre || 'Administrador'}</strong>
            </p>
          </div>
          <span className="role-pill">{usuarioActual?.rol || 'admin'}</span>
        </div>

        <div className="topbar-actions">
          <Link to="/aula" className="btn btn-outline-light btn-sm">
            Ir al Aula
          </Link>
          <button onClick={logout} className="btn btn-primary btn-sm">
            Cerrar sesión
          </button>
        </div>
      </header>

      <main className="page-container">
        {error && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        <div className="tabs">
          <button
            className={`tab-btn ${tab === 'usuarios' ? 'active' : ''}`}
            onClick={() => setTab('usuarios')}
          >
            Gestión de Usuarios ({usuarios.length})
          </button>
          <button
            className={`tab-btn ${tab === 'invitaciones' ? 'active' : ''}`}
            onClick={() => setTab('invitaciones')}
          >
            Invitaciones de un solo uso
          </button>
        </div>

        {tab === 'usuarios' && (
          <>
            <section className="card">
              <div className="card-header">
                <h2 className="card-title">
                  {editandoId ? `Editando usuario #${editandoId}` : 'Registrar nuevo usuario'}
                </h2>
                {editandoId && (
                  <button type="button" className="btn btn-outline btn-sm" onClick={limpiarFormulario}>
                    Cancelar edición
                  </button>
                )}
              </div>

              <form onSubmit={handleGuardarUsuario}>
                <div className="form-grid">
                  <div className="form-group">
                    <label>Nombre completo *</label>
                    <input
                      className="input"
                      required
                      value={formUser.nombre}
                      onChange={(e) => setFormUser({ ...formUser, nombre: e.target.value })}
                      placeholder="Ej. Laura Gómez"
                    />
                  </div>

                  <div className="form-group">
                    <label>Correo electrónico *</label>
                    <input
                      className="input"
                      type="email"
                      required
                      value={formUser.correo}
                      onChange={(e) => setFormUser({ ...formUser, correo: e.target.value })}
                      placeholder="estudiante@guionica.com"
                    />
                  </div>

                  <div className="form-group">
                    <label>{editandoId ? 'Nueva contraseña (opcional)' : 'Contraseña inicial *'}</label>
                    <input
                      className="input"
                      type="password"
                      required={!editandoId}
                      value={formUser.password}
                      onChange={(e) => setFormUser({ ...formUser, password: e.target.value })}
                      placeholder={editandoId ? 'Dejar vacío para no cambiar' : 'Mínimo 6 caracteres'}
                    />
                  </div>

                  <div className="form-group">
                    <label>Celular</label>
                    <input
                      className="input"
                      value={formUser.celular}
                      onChange={(e) => setFormUser({ ...formUser, celular: e.target.value })}
                      placeholder="300 000 0000"
                    />
                  </div>

                  <div className="form-group">
                    <label>Rol en plataforma *</label>
                    <select
                      className="select"
                      value={formUser.rol_id}
                      onChange={(e) => setFormUser({ ...formUser, rol_id: e.target.value })}
                    >
                      <option value="1">Administrador (1)</option>
                      <option value="2">Profesor / Script Doctor (2)</option>
                      <option value="3">Estudiante (3)</option>
                    </select>
                  </div>
                </div>

                <div style={{ marginTop: 18, display: 'flex', gap: 10 }}>
                  <button type="submit" className="btn btn-primary">
                    {editandoId ? 'Guardar cambios' : 'Crear usuario'}
                  </button>
                </div>
              </form>
            </section>

            <section className="card">
              <div className="card-header">
                <h2 className="card-title">Usuarios registrados</h2>
                <button className="btn btn-outline btn-sm" onClick={cargarUsuarios}>
                  Actualizar lista
                </button>
              </div>

              {loading ? (
                <p>Cargando usuarios...</p>
              ) : (
                <div className="table-wrapper">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Nombre</th>
                        <th>Correo</th>
                        <th>Celular</th>
                        <th>Rol</th>
                        <th>Estado</th>
                        <th>Acciones</th>
                      </tr>
                    </thead>
                    <tbody>
                      {usuarios.map((u) => (
                        <tr key={u.id}>
                          <td>#{u.id}</td>
                          <td><strong>{u.nombre}</strong></td>
                          <td>{u.correo}</td>
                          <td>{u.celular || '—'}</td>
                          <td>
                            <span className="badge badge-role">{u.rol || `Rol ${u.rol_id}`}</span>
                          </td>
                          <td>
                            <span className={`badge ${u.activo ? 'badge-active' : 'badge-inactive'}`}>
                              {u.activo ? 'Activo' : 'Retirado'}
                            </span>
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                              <button
                                className="btn btn-navy btn-sm"
                                onClick={() => handleEditarClick(u)}
                              >
                                Editar
                              </button>
                              <button
                                className="btn btn-outline btn-sm"
                                onClick={() => handleToggleEstado(u)}
                              >
                                {u.activo ? 'Retirar' : 'Activar'}
                              </button>
                              <button
                                className="btn btn-danger btn-sm"
                                onClick={() => handleEliminarUsuario(u)}
                              >
                                Eliminar
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                      {usuarios.length === 0 && (
                        <tr>
                          <td colSpan="7" style={{ textAlign: 'center', color: '#64748b' }}>
                            No hay usuarios registrados.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}

        {tab === 'invitaciones' && (
          <section className="card">
            <div className="card-header">
              <h2 className="card-title">Generar invitación de registro</h2>
            </div>

            <form onSubmit={handleCrearInvitacion} style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <input
                className="input"
                type="email"
                required
                placeholder="correo.invitado@ejemplo.com"
                value={correoInvitacion}
                onChange={(e) => setCorreoInvitacion(e.target.value)}
                style={{ maxWidth: 380 }}
              />
              <button type="submit" className="btn btn-primary">
                Generar token
              </button>
            </form>

            {invitacionCreada && (
              <div style={{ marginTop: 20, padding: 16, background: '#f8fafc', borderRadius: 8, border: '1px solid #cbd5e1' }}>
                <p style={{ margin: '0 0 6px' }}>
                  <strong>Invitación creada para:</strong> {invitacionCreada.correo}
                </p>
                <p style={{ margin: 0, wordBreak: 'break-all', fontFamily: 'monospace', fontSize: '0.9rem' }}>
                  <strong>Token:</strong> {invitacionCreada.token}
                </p>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}