import { apiRequest } from "./client";
import { Theme } from "../types";

export function listThemes() {
  return apiRequest<{ themes: Theme[] }>("/api/themes");
}

export function createTheme(label: string) {
  return apiRequest<{ theme: Theme }>("/api/themes", { method: "POST", body: { label } });
}

export function updateTheme(id: string, body: { label?: string; keywords?: string[] }) {
  return apiRequest<{ theme: Theme }>(`/api/themes/${id}`, { method: "PATCH", body });
}

export function deleteTheme(id: string) {
  return apiRequest<void>(`/api/themes/${id}`, { method: "DELETE" });
}

export function reassignAll() {
  return apiRequest<{ updated: number }>("/api/themes/reassign-all", { method: "POST" });
}
