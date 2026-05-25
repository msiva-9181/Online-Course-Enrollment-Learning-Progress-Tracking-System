import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../api/axiosClient.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('learntrack_token'));
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem('learntrack_user');
    return stored ? JSON.parse(stored) : null;
  });
  const [loading, setLoading] = useState(Boolean(token));

  useEffect(() => {
    let ignore = false;

    async function loadProfile() {
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const response = await api.get('/auth/profile');
        if (!ignore) {
          setUser(response.data.data);
          localStorage.setItem('learntrack_user', JSON.stringify(response.data.data));
        }
      } catch {
        if (!ignore) {
          logout();
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    loadProfile();
    return () => {
      ignore = true;
    };
  }, [token]);

  function persistAuth(payload) {
    localStorage.setItem('learntrack_token', payload.token);
    localStorage.setItem('learntrack_user', JSON.stringify(payload.user));
    setToken(payload.token);
    setUser(payload.user);
  }

  async function login(credentials) {
    const response = await api.post('/auth/login', credentials);
    persistAuth(response.data.data);
    return response.data;
  }

  async function register(values) {
    const response = await api.post('/auth/register', values);
    persistAuth(response.data.data);
    return response.data;
  }

  function logout() {
    localStorage.removeItem('learntrack_token');
    localStorage.removeItem('learntrack_user');
    setToken(null);
    setUser(null);
  }

  const value = useMemo(
    () => ({
      token,
      user,
      loading,
      isAuthenticated: Boolean(token && user),
      login,
      register,
      logout
    }),
    [loading, token, user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);

  if (!value) {
    throw new Error('useAuth must be used inside AuthProvider');
  }

  return value;
}

