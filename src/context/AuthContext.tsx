import React, { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import api, { registerUnauthorizedHandler, setAccessToken } from '../api/axios';
import type { AuthUser } from '../types';

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  register: (payload: {
    name: string;
    username?: string;
    email: string;
    password: string;
  }) => Promise<AuthUser>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  updateLocalUser: (user: AuthUser) => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const clearSession = useCallback(() => {
    setAccessToken(null);
    setToken(null);
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const res = await api.get<{ user: AuthUser | null }>('/auth/session');
      if (res.data.user) {
        setUser(res.data.user);
      } else {
        clearSession();
      }
    } catch {
      clearSession();
    } finally {
      setLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    registerUnauthorizedHandler(() => {
      clearSession();
    });
    void refreshUser();
    return () => registerUnauthorizedHandler(null);
  }, [clearSession, refreshUser]);

  const login = useCallback(async (email: string, password: string): Promise<AuthUser> => {
    const res = await api.post<{ user: AuthUser; token: string }>('/auth/login', {
      email,
      password,
    });
    setAccessToken(res.data.token);
    setToken(res.data.token);
    setUser(res.data.user);
    return res.data.user;
  }, []);

  const register = useCallback(
    async (payload: {
      name: string;
      username?: string;
      email: string;
      password: string;
    }): Promise<AuthUser> => {
      const res = await api.post<{ user: AuthUser; token: string }>('/auth/register', payload);
      setAccessToken(res.data.token);
      setToken(res.data.token);
      setUser(res.data.user);
      return res.data.user;
    },
    []
  );

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Clear local state regardless of network failure
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const updateLocalUser = useCallback((updated: AuthUser) => {
    setUser(updated);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      loading,
      login,
      register,
      logout,
      refreshUser,
      updateLocalUser,
    }),
    [user, token, loading, login, register, logout, refreshUser, updateLocalUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
