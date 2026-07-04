import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import * as authService from '@/services/authService';

export const AuthContext = createContext(null);

function readStored() {
  // "Remember me" logins live in localStorage; session logins in sessionStorage
  const token = localStorage.getItem('ead-token') || sessionStorage.getItem('ead-token');
  const rawUser = localStorage.getItem('ead-user') || sessionStorage.getItem('ead-user');
  try {
    return { token, user: rawUser ? JSON.parse(rawUser) : null };
  } catch {
    return { token: null, user: null };
  }
}

export function AuthProvider({ children }) {
  const [{ token, user }, setAuth] = useState(readStored);
  const [loading, setLoading] = useState(Boolean(readStored().token));

  // Validate the stored token on mount and refresh the user profile
  useEffect(() => {
    if (!token) return;
    authService
      .getMe()
      .then(({ user: fresh }) => setAuth((prev) => ({ ...prev, user: fresh })))
      .catch(() => clearStorage())
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const persist = useCallback((nextToken, nextUser, remember) => {
    clearStorage();
    const store = remember ? localStorage : sessionStorage;
    store.setItem('ead-token', nextToken);
    store.setItem('ead-user', JSON.stringify(nextUser));
    setAuth({ token: nextToken, user: nextUser });
  }, []);

  const login = useCallback(
    async (email, password, remember) => {
      const data = await authService.login({ email, password, remember });
      persist(data.token, data.user, remember);
      return data.user;
    },
    [persist]
  );

  const register = useCallback(
    async (name, email, password) => {
      const data = await authService.register({ name, email, password });
      persist(data.token, data.user, true);
      return data.user;
    },
    [persist]
  );

  const logout = useCallback(() => {
    clearStorage();
    setAuth({ token: null, user: null });
  }, []);

  function clearStorage() {
    ['ead-token', 'ead-user'].forEach((k) => {
      localStorage.removeItem(k);
      sessionStorage.removeItem(k);
    });
  }

  const value = useMemo(
    () => ({ token, user, loading, isAuthenticated: Boolean(token), isAdmin: user?.role === 'admin', login, register, logout }),
    [token, user, loading, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
