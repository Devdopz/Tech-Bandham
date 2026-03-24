"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { clearAuthSession, getStoredToken, getStoredUser, setAuthSession } from "@/lib/storage";
import type { AuthResponse, AuthUser } from "@/types";

interface AuthContextValue {
  token: string | null;
  user: AuthUser | null;
  isAuthenticated: boolean;
  isReady: boolean;
  saveSession: (response: AuthResponse) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [session, setSession] = useState<{
    token: string | null;
    user: AuthUser | null;
    isReady: boolean;
  }>({
    token: null,
    user: null,
    isReady: false,
  });

  useEffect(() => {
    const frameId = window.requestAnimationFrame(() => {
      setSession({
        token: getStoredToken(),
        user: getStoredUser(),
        isReady: true,
      });
    });

    return () => {
      window.cancelAnimationFrame(frameId);
    };
  }, []);

  const saveSession = (response: AuthResponse) => {
    setAuthSession(response);
    setSession({
      token: response.token,
      user: response.user,
      isReady: true,
    });
  };

  const logout = () => {
    clearAuthSession();
    setSession({
      token: null,
      user: null,
      isReady: true,
    });
  };

  return (
    <AuthContext.Provider
      value={{
        token: session.token,
        user: session.user,
        isAuthenticated: Boolean(session.token),
        isReady: session.isReady,
        saveSession,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
};
