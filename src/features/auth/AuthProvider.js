import React from 'react';
import { getSession, loginUser, logout, registerUser } from './authRepo';

const AuthContext = React.createContext(null);

export function AuthProvider({ children }) {
  const [hydrating, setHydrating] = React.useState(true);
  const [session, setSession] = React.useState(null);

  React.useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const s = await getSession();
        if (alive) setSession(s);
      } finally {
        if (alive) setHydrating(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const register = React.useCallback(async (payload) => {
    return await registerUser(payload);
  }, []);

  const login = React.useCallback(async (payload) => {
    const s = await loginUser(payload);
    setSession(s);
    return s;
  }, []);

  const signOut = React.useCallback(async () => {
    await logout();
    setSession(null);
  }, []);

  const value = React.useMemo(
    () => ({
      hydrating,
      session,
      isLoggedIn: Boolean(session),
      register,
      login,
      logout: signOut,
    }),
    [hydrating, session, register, login, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = React.useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

