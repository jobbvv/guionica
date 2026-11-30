import { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('guionica_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [token, setToken] = useState(() => localStorage.getItem('guionica_token') || '');

  const login = (userData, jwtToken = '') => {
    setUser(userData);
    setToken(jwtToken);
    localStorage.setItem('guionica_user', JSON.stringify(userData));
    if (jwtToken) {
      localStorage.setItem('guionica_token', jwtToken);
    }
  };

  const logout = () => {
    setUser(null);
    setToken('');
    localStorage.removeItem('guionica_user');
    localStorage.removeItem('guionica_token');
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout, isAuthenticated: Boolean(user) }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}