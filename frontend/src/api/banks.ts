import { apiRequest } from "./client";

export interface BankInfo {
  name: string;
  color: string;
}

export function listBanks() {
  return apiRequest<{ banks: BankInfo[] }>("/api/banks");
}
