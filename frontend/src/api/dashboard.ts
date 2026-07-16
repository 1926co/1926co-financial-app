import { apiRequest } from "./client";
import { DashboardSummary, PeriodKey } from "../types";

export function getDashboardSummary(period: PeriodKey, bank?: string) {
  return apiRequest<DashboardSummary>("/api/dashboard/summary", {
    query: { period, bank: bank && bank !== "All" ? bank : undefined },
  });
}
