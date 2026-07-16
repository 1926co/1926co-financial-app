export type PeriodKey = "week" | "month" | "3month" | "all";

/** Returns the inclusive start date for a period filter, or null for "all time". */
export function periodStartDate(period: PeriodKey, now: Date = new Date()): Date | null {
  const d = new Date(now);
  switch (period) {
    case "week":
      d.setDate(d.getDate() - 7);
      return d;
    case "month":
      return new Date(now.getFullYear(), now.getMonth(), 1);
    case "3month":
      d.setMonth(d.getMonth() - 3);
      return d;
    case "all":
    default:
      return null;
  }
}
