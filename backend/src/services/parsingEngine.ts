import { detectBank, UNKNOWN_BANK_COLOR } from "./bankRegistry";

export interface ParsedEmailInput {
  senderAddress: string;
  subject: string;
  body: string;
  /** Fallback date if none found in the body — usually the email's received date. */
  receivedAt: Date;
  messageId?: string;
}

export interface ParsedTransaction {
  date: string; // YYYY-MM-DD
  description: string;
  amount: number; // signed: negative = expense, positive = income
  currency: string; // ISO 4217, e.g. GBP/USD/NGN
  type: "income" | "expense";
  bank: string;
  sourceMessageId?: string;
}

// Reference regex from the spec (section 6.5), kept as named exports so a
// per-bank extractor can reuse pieces of the generic one instead of
// duplicating regex.
export const AMOUNT_RE = /[£$](\d[\d,]*\.?\d*)|ngn\s*([\d,]+\.?\d*)|₦\s*([\d,]+\.?\d*)/i;
export const DATE_RE =
  /(\d{1,2}[\s/-](?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[\s/-]\d{2,4}|\d{4}-\d{2}-\d{2})/i;
export const MERCHANT_RE = /(?:to|at|for|from)\s+([A-Za-z0-9\s&'.]+?)(?:\s+on|\s+-|$)/i;
export const INCOME_RE = /(credit|received|salary|refund|deposit|you got)/i;
// "Desc:" style field seen in Nigerian bank debit/credit alerts (PRD 6.2)
export const DESC_FIELD_RE = /desc(?:ription)?[:\-]\s*([^\n\r]+)/i;

/** A bank-specific extractor may override any field the generic one gets wrong. */
export interface BankExtractor {
  /** Return true if this extractor should handle the given email. */
  matches(input: ParsedEmailInput): boolean;
  extract(input: ParsedEmailInput): ParsedTransaction | null;
}

interface ParsedAmount {
  value: number;
  currency: string;
}

function parseAmount(text: string): ParsedAmount | null {
  const m = text.match(AMOUNT_RE);
  if (!m) return null;
  // Group 1 = £ or $ amount, group 2 = "ngn ..." amount, group 3 = ₦ amount.
  // The [£$] character class collapses both symbols into group 1, so check
  // the actual matched text for which symbol it was.
  const raw = m[1] ?? m[2] ?? m[3];
  const currency = m[2] !== undefined || m[3] !== undefined ? "NGN" : m[0].includes("$") ? "USD" : "GBP";
  const val = parseFloat(raw.replace(/,/g, ""));
  return Number.isFinite(val) ? { value: val, currency } : null;
}

function parseDate(text: string, fallback: Date): string {
  const m = text.match(DATE_RE);
  if (m) {
    const d = new Date(m[1]);
    if (!isNaN(d.getTime())) return d.toISOString().slice(0, 10);
  }
  return fallback.toISOString().slice(0, 10);
}

function parseDescription(text: string): string {
  const descField = text.match(DESC_FIELD_RE);
  if (descField) return descField[1].trim();
  const merchant = text.match(MERCHANT_RE);
  if (merchant) return merchant[1].trim();
  return "Bank transaction";
}

/**
 * The generic, bank-agnostic extractor from PRD 6.5. Used whenever no
 * bank-specific extractor in the registry claims the email.
 */
export const genericExtractor: BankExtractor = {
  matches: () => true,
  extract(input) {
    const text = `${input.subject}\n${input.body}`;
    const amount = parseAmount(text);
    if (amount === null) return null;

    const type: "income" | "expense" = INCOME_RE.test(text) ? "income" : "expense";
    const bank = detectBank(input.senderAddress, text)?.name ?? "Unknown";
    const date = parseDate(text, input.receivedAt);
    const description = parseDescription(text);

    return {
      date,
      description,
      amount: type === "income" ? Math.abs(amount.value) : -Math.abs(amount.value),
      currency: amount.currency,
      type,
      bank,
      sourceMessageId: input.messageId,
    };
  },
};

/**
 * Registry of bank-specific extractors, tried in order before the generic
 * fallback. Empty today — the generic extractor already covers every sample
 * format in the spec — but this is the seam for tuning a real bank's exact
 * template (e.g. Barclays' actual HTML notification layout) without touching
 * shared parsing logic.
 */
export const bankExtractorRegistry: BankExtractor[] = [];

export function parseBankEmail(input: ParsedEmailInput): ParsedTransaction | null {
  for (const extractor of bankExtractorRegistry) {
    if (extractor.matches(input)) {
      const result = extractor.extract(input);
      if (result) return result;
    }
  }
  return genericExtractor.extract(input);
}

/** Used by the manual "Add from email" paste flow, which has no sender address. */
export function parsePastedEmailText(text: string, now: Date = new Date()): ParsedTransaction | null {
  return parseBankEmail({
    senderAddress: "",
    subject: "",
    body: text,
    receivedAt: now,
  });
}

export { UNKNOWN_BANK_COLOR };
