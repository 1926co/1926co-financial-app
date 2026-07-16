/**
 * Bank notification emails arrive in whatever currency the sending bank
 * uses (PRD 6.5 amount regex matches £/$/NGN/₦) — that's detected from the
 * email text itself in parsingEngine.ts and stored per-transaction.
 *
 * The dashboard, however, reports in the *user's* home currency (set at
 * signup from their country, editable later in Setup) rather than a
 * hardcoded GBP — a Nigerian user with a Wise GBP side-account should see
 * their totals in Naira, not Sterling. `toHomeCurrency` converts any
 * transaction's amount into that home currency for aggregation.
 *
 * These FX rates are a static placeholder, not a live feed — swap for a
 * real FX rate API before this goes anywhere near production.
 */
export const CURRENCY_SYMBOLS: Record<string, string> = {
  GBP: "£",
  USD: "$",
  NGN: "₦",
};

// All rates expressed relative to GBP as a pivot so any currency can convert
// to any other via amount -> GBP -> target, without an O(n^2) rate table.
const FX_TO_GBP: Record<string, number> = {
  GBP: 1,
  USD: 0.79,
  NGN: 0.00051,
};

/** ISO 3166-1 alpha-2 country -> ISO 4217 currency, used to default homeCurrency at signup. */
export const COUNTRY_CURRENCY: Record<string, string> = {
  GB: "GBP",
  US: "USD",
  NG: "NGN",
};

export function currencyForCountry(country: string): string {
  return COUNTRY_CURRENCY[country] ?? "GBP";
}

export function currencySymbol(currency: string): string {
  return CURRENCY_SYMBOLS[currency] ?? currency + " ";
}

export function toHomeCurrency(amount: number, fromCurrency: string, homeCurrency: string): number {
  const fromRate = FX_TO_GBP[fromCurrency] ?? 1;
  const homeRate = FX_TO_GBP[homeCurrency] ?? 1;
  return (amount * fromRate) / homeRate;
}
