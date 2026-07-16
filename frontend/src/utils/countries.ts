// Mirrors backend COUNTRY_CURRENCY (currency.ts) — keep in sync until this
// moves behind a proper admin-managed lookup.
export const COUNTRIES: { code: string; label: string; currency: string }[] = [
  { code: "GB", label: "United Kingdom", currency: "GBP" },
  { code: "US", label: "United States", currency: "USD" },
  { code: "NG", label: "Nigeria", currency: "NGN" },
];

/** Best-effort guess from the browser locale, falling back to GB. */
export function detectCountry(): string {
  try {
    const region = new Intl.Locale(navigator.language).maximize().region;
    if (region && COUNTRIES.some((c) => c.code === region)) return region;
  } catch {
    // Intl.Locale not supported / parse failed — fall through to default.
  }
  return "GB";
}
