import { apiRequest } from "./client";
import { LinkedAccount, EmailProviderType } from "../types";

export function listAccounts() {
  return apiRequest<{ accounts: LinkedAccount[] }>("/api/accounts");
}

export function createAccount(input: { provider: EmailProviderType; label: string; address: string }) {
  return apiRequest<{ account: LinkedAccount }>("/api/accounts", { method: "POST", body: input });
}

export function syncAccount(id: string) {
  return apiRequest<{ outcome: { scanned: number; inserted: number } }>(`/api/accounts/${id}/sync`, {
    method: "POST",
  });
}

export function removeAccount(id: string) {
  return apiRequest<void>(`/api/accounts/${id}`, { method: "DELETE" });
}
