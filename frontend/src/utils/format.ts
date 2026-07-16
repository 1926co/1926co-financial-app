export const CURRENCY_SYMBOLS: Record<string, string> = {
  GBP: "£",
  USD: "$",
  NGN: "₦",
};

export function currencySymbol(currency: string): string {
  return CURRENCY_SYMBOLS[currency] ?? currency + " ";
}

/** Formats an amount in its own currency (ledger rows) rather than converting to home currency. */
export function fmtCurrency(n: number, currency: string): string {
  const symbol = CURRENCY_SYMBOLS[currency] ?? currency + " ";
  return symbol + Math.abs(n).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// Mirrors backend services/currency.ts — keep in sync. Used for client-side
// aggregates (e.g. per-theme totals in ThemesPage) where re-fetching from
// the server for every keyword edit would be wasteful.
const FX_TO_GBP: Record<string, number> = {
  GBP: 1,
  USD: 0.79,
  NGN: 0.00051,
};

export function toHomeCurrency(amount: number, fromCurrency: string, homeCurrency: string): number {
  const fromRate = FX_TO_GBP[fromCurrency] ?? 1;
  const homeRate = FX_TO_GBP[homeCurrency] ?? 1;
  return (amount * fromRate) / homeRate;
}

// Populated once from GET /api/banks (see api/banks.ts) rather than
// hardcoded — bank reference data is DB-backed so it can be edited from a
// future admin layer without a frontend deploy.
let bankColors: Record<string, string> = {};

export function setBankColors(banks: { name: string; color: string }[]): void {
  bankColors = Object.fromEntries(banks.map((b) => [b.name, b.color]));
}

export function bankColor(bank: string): string {
  return bankColors[bank] ?? "#888780";
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}
