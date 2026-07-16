import { apiRequest, sseUrl } from "./client";
import { Transaction } from "../types";

export function updateReportNow() {
  return apiRequest<{ outcome: { scanned: number; inserted: number }; lastUpdated: string }>("/api/sync/update", {
    method: "POST",
  });
}

/** Only valid on Pro — server returns 403 (via `requirePro`) otherwise. */
export function liveStreamUrl() {
  return sseUrl("/api/sync/stream");
}

export function parseEmailText(text: string) {
  return apiRequest<{ transaction: Transaction }>("/api/parse", { method: "POST", body: { text } });
}
