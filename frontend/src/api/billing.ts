import { apiRequest } from "./client";
import { PlanStatus } from "../types";

export function getPlan() {
  return apiRequest<{ plan: PlanStatus }>("/api/billing/plan");
}

export function upgrade() {
  return apiRequest<{ checkoutUrl: string; plan?: PlanStatus }>("/api/billing/upgrade", { method: "POST" });
}

export function downgrade() {
  return apiRequest<{ plan: PlanStatus }>("/api/billing/downgrade", { method: "POST" });
}
