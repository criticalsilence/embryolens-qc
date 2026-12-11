"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiDemoSwitch, apiGetMe, apiLogout } from "./client-api";
import { withBasePath } from "./utils";

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: string;
  experienceTier: string;
  researchConsentAt: string | null;
}

interface AuthContextValue {
  user: SessionUser | null;
  demoUsers: SessionUser[];
  loading: boolean;
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  refreshUser: () => Promise<void>;
  switchDemoUser: (email: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [demoUsers, setDemoUsers] = useState<SessionUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const refreshUser = useCallback(async () => {
    try {
      const data = await apiGetMe();
      setUser(data.user ?? null);
      setDemoUsers(data.demoUsers ?? []);
      if (!data.user) {
        setAuthModalOpen(true);
      }
    } catch (err) {
      console.error("Failed to fetch session:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
    // Register lightweight PWA service worker
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register(withBasePath("/sw.js")).catch(() => {});
    }
  }, [refreshUser]);

  const switchDemoUser = async (email: string) => {
    const res = await apiDemoSwitch(email);
    if (res.ok && res.data.user) {
      setUser(res.data.user);
      setAuthModalOpen(false);
    }
  };

  const logout = async () => {
    await apiLogout();
    setUser(null);
    setAuthModalOpen(true);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        demoUsers,
        loading,
        authModalOpen,
        setAuthModalOpen,
        refreshUser,
        switchDemoUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
