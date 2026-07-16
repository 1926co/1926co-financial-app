import { prisma } from "../db/prisma";

/**
 * Only emails from an allowlisted bank sender are ever read by the sync engine
 * (PRD 6.1 / 9.3). Bank definitions live in the DB (see the `Bank` model and
 * prisma/seed.ts) rather than a hardcoded array, so a future admin layer can
 * add/edit banks without a code deploy.
 *
 * Lookups (detectBank/bankColor/isAllowlistedSender) are called synchronously
 * from many places in the request path, so the registry is loaded into memory
 * once at server startup (see server.ts) and cached here. Call
 * `reloadBankRegistry()` after any admin edit to the Bank table to pick up
 * changes without a restart.
 */
export interface BankDefinition {
  name: string;
  color: string;
  senderDomains: string[];
  nameMatchers: RegExp[];
}

export const UNKNOWN_BANK_COLOR = "#888780";

let cache: BankDefinition[] = [];

export async function loadBankRegistry(): Promise<BankDefinition[]> {
  const rows = await prisma.bank.findMany({ orderBy: { sortOrder: "asc" } });
  cache = rows.map((row) => ({
    name: row.name,
    color: row.color,
    senderDomains: row.senderDomains,
    nameMatchers: row.nameMatchers.map((pattern) => new RegExp(pattern, "i")),
  }));
  return cache;
}

/** Re-reads the Bank table into the in-memory cache — call after an admin edits it. */
export async function reloadBankRegistry(): Promise<void> {
  await loadBankRegistry();
}

export function listBanks(): BankDefinition[] {
  return cache;
}

export function isAllowlistedSender(senderAddress: string): boolean {
  const s = senderAddress.toLowerCase();
  return cache.some((b) => b.senderDomains.some((d) => s.endsWith(d)));
}

export function detectBank(senderAddress: string, text: string): BankDefinition | null {
  const sender = senderAddress.toLowerCase();
  for (const bank of cache) {
    if (bank.senderDomains.some((d) => sender.endsWith(d))) return bank;
  }
  for (const bank of cache) {
    if (bank.nameMatchers.some((re) => re.test(text))) return bank;
  }
  return null;
}

export function bankColor(bankName: string): string {
  return cache.find((b) => b.name === bankName)?.color ?? UNKNOWN_BANK_COLOR;
}
