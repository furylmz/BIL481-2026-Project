import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getCurrentUser, initCsrf, logout } from '../api/unihelpApi.js';

const AuthContext = createContext(null);

export function AuthProvider({ children, initialUser }) {
  const hasExplicitInitialUser = initialUser !== undefined;
  const [user, setUser] = useState(hasExplicitInitialUser ? initialUser : null);
  const [loading, setLoading] = useState(!hasExplicitInitialUser);

  const refreshUser = useCallback(async () => {
    try {
      const account = await getCurrentUser();
      setUser(account && account.displayAlias ? account : null);
      return account;
    } catch {
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (hasExplicitInitialUser) return undefined;
    let active = true;

    async function bootstrapSession() {
      await initCsrf().catch(() => null);
      const account = await getCurrentUser().catch(() => null);
      if (!active) return;
      setUser(account && account.displayAlias ? account : null);
      setLoading(false);
    }

    bootstrapSession();
    return () => {
      active = false;
    };
  }, [hasExplicitInitialUser]);

  const loginSuccess = useCallback((account) => {
    setUser(account || null);
    setLoading(false);
  }, []);

  const signOut = useCallback(async () => {
    await logout().catch(() => null);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      setUser,
      loginSuccess,
      refreshUser,
      signOut,
    }),
    [user, loading, loginSuccess, refreshUser, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
