import { apiRequest } from "./client";
import { PlanStatus } from "../types";

export interface PublicUser {
  id: string;
  email: string;
  country: string;
  homeCurrency: string;
}

export interface AuthResponse {
  token: string;
  user: PublicUser;
  plan: PlanStatus;
}

export function signup(email: string, password: string, country: string) {
  return apiRequest<AuthResponse>("/api/auth/signup", { method: "POST", body: { email, password, country } });
}

export function login(email: string, password: string) {
  return apiRequest<AuthResponse>("/api/auth/login", { method: "POST", body: { email, password } });
}

export function me() {
  return apiRequest<{ user: PublicUser; plan: PlanStatus }>("/api/auth/me");
}

export function updateProfile(country: string) {
  return apiRequest<{ user: PublicUser }>("/api/auth/profile", { method: "PATCH", body: { country } });
}
