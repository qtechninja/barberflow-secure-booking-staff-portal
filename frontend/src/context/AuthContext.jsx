import { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem('barberflow_user');
      const token = localStorage.getItem('barberflow_token');
      return stored && token ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  function login(userData, token) {
    setUser(userData);
    localStorage.setItem('barberflow_token', token);
    localStorage.setItem('barberflow_user', JSON.stringify(userData));
  }

  function logout() {
    setUser(null);
    localStorage.removeItem('barberflow_token');
    localStorage.removeItem('barberflow_user');
  }

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
