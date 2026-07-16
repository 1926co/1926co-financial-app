import { apiRequest } from "./client";
import { Transaction, PeriodKey, TxnType } from "../types";

export interface TxnFilters {
  period: PeriodKey;
  bank?: string;
  type?: TxnType;
  themeId?: string;
}

export function listTransactions(filters: TxnFilters) {
  return apiRequest<{ transactions: Transaction[] }>("/api/transactions", {
    query: {
      period: filters.period,
      bank: filters.bank && filters.bank !== "All" ? filters.bank : undefined,
      type: filters.type,
      themeId: filters.themeId && filters.themeId !== "All" ? filters.themeId : undefined,
    },
  });
}

export interface CreateTxnInput {
  date: string;
  description: string;
  amount: number;
  type: TxnType;
  bank: string;
  themeId?: string;
}

export function createTransaction(input: CreateTxnInput) {
  return apiRequest<{ transaction: Transaction }>("/api/transactions", { method: "POST", body: input });
}

export function updateTransaction(id: string, patch: Partial<CreateTxnInput>) {
  return apiRequest<{ transaction: Transaction }>(`/api/transactions/${id}`, { method: "PATCH", body: patch });
}

export function deleteTransaction(id: string) {
  return apiRequest<void>(`/api/transactions/${id}`, { method: "DELETE" });
}
