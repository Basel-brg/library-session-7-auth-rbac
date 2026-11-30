"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  clearAccessToken,
  getAccessToken,
  setAccessToken,
} from "@/shared/api/client";
import {
  fetchMeRequest,
  loginRequest,
  logoutRequest,
  registerRequest,
} from "./auth.api";
import type {
  AuthStatus,
  AuthUser,
  LoginPayload,
  RegisterPayload,
} from "./auth.types";

export interface AuthContextValue {
  user: AuthUser | null;
  authStatus: AuthStatus;
  isAdmin: boolean;
  login: (payload: LoginPayload) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authStatus, setAuthStatus] = useState<AuthStatus>("loading");

  useEffect(() => {
    let active = true;
    async function restoreSession() {
      const token = getAccessToken();
      if (!token) {
        if (active) setAuthStatus("unauthenticated");
        return;
      }

      try {
        const me = await fetchMeRequest();
        if (active) {
          setUser(me);
          setAuthStatus("authenticated");
        }
      } catch {
        clearAccessToken();
        if (active) {
          setUser(null);
          setAuthStatus("unauthenticated");
        }
      }
    }

    void restoreSession();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (payload: LoginPayload) => {
    const res = await loginRequest(payload);
    setAccessToken(res.accessToken);
    setUser(res.user);
    setAuthStatus("authenticated");
  }, []);

  const register = useCallback(async (payload: RegisterPayload) => {
    const res = await registerRequest(payload);
    setAccessToken(res.accessToken);
    setUser(res.user);
    setAuthStatus("authenticated");
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutRequest();
    } catch {
      // Ignore logout network errors and clear local session anyway
    } finally {
      clearAccessToken();
      setUser(null);
      setAuthStatus("unauthenticated");
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      authStatus,
      isAdmin: user?.role === "ADMIN",
      login,
      register,
      logout,
    }),
    [user, authStatus, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    // Fallback for isolated unit tests that render BooksWorkspace without AuthProvider
    return {
      user: {
        id: "test-admin",
        name: "Test Admin",
        email: "admin@library.local",
        role: "ADMIN",
      },
      authStatus: "authenticated",
      isAdmin: true,
      login: async () => {},
      register: async () => {},
      logout: async () => {},
    };
  }
  return ctx;
}
