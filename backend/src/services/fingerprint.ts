import { createHash } from "crypto";

export interface FingerprintInput {
  bank: string;
  amount: number;
  date: string;
  description: string;
  sourceMessageId?: string;
}

/**
 * Stable fingerprint for a transaction, used as the DB unique key
 * (userId, fingerprint) to prevent duplicate inserts across repeated syncs
 * (PRD 6.3). Prefers the email's message-id when available since it's the
 * strongest signal; falls back to the field combination for manual/paste
 * entries which have no message-id.
 */
export function computeFingerprint(input: FingerprintInput): string {
  const basis = input.sourceMessageId
    ? `mid:${input.sourceMessageId}`
    : `${input.bank}|${input.amount}|${input.date}|${input.description.trim().toLowerCase()}`;
  return createHash("sha256").update(basis).digest("hex");
}
