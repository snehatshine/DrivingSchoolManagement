import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authApi } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('fg_token'));
  const [loading, setLoading] = useState(true);

  const persistSession = useCallback((nextUser, nextToken) => {
    setUser(nextUser);
    setToken(nextToken);
    localStorage.setItem('fg_token', nextToken);
    localStorage.setItem('fg_user', JSON.stringify(nextUser));
  }, []);

  const login = useCallback(
    async (email, password) => {
      const { user: nextUser, token: nextToken } = await authApi.login(email, password);
      persistSession(nextUser, nextToken);
      return nextUser;
    },
    [persistSession]
  );

  const demoLogin = useCallback(
    async (role) => {
      const { user: nextUser, token: nextToken } = await authApi.demoLogin(role);
      persistSession(nextUser, nextToken);
      return nextUser;
    },
    [persistSession]
  );

  const logout = useCallback(() => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('fg_token');
    localStorage.removeItem('fg_user');
  }, []);

  useEffect(() => {
    const storedToken = localStorage.getItem('fg_token');
    const storedUser = localStorage.getItem('fg_user');
    if (!storedToken || !storedUser) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    try {
      setToken(storedToken);
      setUser(JSON.parse(storedUser));
    } catch {
      logout();
      setLoading(false);
      return;
    }

    // Verify stored token silently against backend; if expired/invalid, clear session
    authApi
      .me()
      .then((res) => {
        if (!cancelled && res?.user) {
          setUser(res.user);
          localStorage.setItem('fg_user', JSON.stringify(res.user));
        }
      })
      .catch((err) => {
        if (!cancelled && err.response?.status === 401) {
          logout();
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [logout]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        login,
        demoLogin,
        logout,
        loading,
        isAuthenticated: Boolean(user),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
