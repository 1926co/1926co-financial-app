import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { setToken } from "../api/client";
import * as authApi from "../api/auth";
import * as billingApi from "../api/billing";
import * as banksApi from "../api/banks";
import { setBankColors } from "../utils/format";
import { PlanStatus } from "../types";

interface AuthUser {
  id: string;
  email: string;
  country: string;
  homeCurrency: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  plan: PlanStatus | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string, country: string) => Promise<void>;
  logout: () => void;
  refreshPlan: () => Promise<void>;
  updateProfile: (country: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [plan, setPlan] = useState<PlanStatus | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    authApi
      .me()
      .then((res) => {
        setUser(res.user);
        setPlan(res.plan);
        banksApi.listBanks().then((r) => setBankColors(r.banks));
      })
      .catch(() => {
        setUser(null);
        setPlan(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const res = await authApi.login(email, password);
    setToken(res.token);
    setUser(res.user);
    setPlan(res.plan);
    banksApi.listBanks().then((r) => setBankColors(r.banks));
  }, []);

  const signup = useCallback(async (email: string, password: string, country: string) => {
    const res = await authApi.signup(email, password, country);
    setToken(res.token);
    setUser(res.user);
    setPlan(res.plan);
    banksApi.listBanks().then((r) => setBankColors(r.banks));
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    setPlan(null);
  }, []);

  const refreshPlan = useCallback(async () => {
    const res = await billingApi.getPlan();
    setPlan(res.plan);
  }, []);

  const updateProfile = useCallback(async (country: string) => {
    const res = await authApi.updateProfile(country);
    setUser(res.user);
  }, []);

  return (
    <AuthContext.Provider value={{ user, plan, loading, login, signup, logout, refreshPlan, updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
