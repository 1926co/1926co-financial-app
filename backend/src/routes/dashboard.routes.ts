import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db/prisma";
import { asyncHandler } from "../utils/asyncHandler";
import { requireAuth } from "../middleware/auth";
import { periodStartDate, PeriodKey } from "../services/periods";
import { bankColor } from "../services/bankRegistry";
import { toHomeCurrency } from "../services/currency";

export const dashboardRouter = Router();
dashboardRouter.use(requireAuth);

const querySchema = z.object({
  period: z.enum(["week", "month", "3month", "all"]).optional().default("month"),
  bank: z.string().optional(),
});

dashboardRouter.get(
  "/summary",
  asyncHandler(async (req, res) => {
    const userId = req.user!.id;
    const homeCurrency = req.user!.homeCurrency;
    const q = querySchema.parse(req.query);
    const start = periodStartDate(q.period as PeriodKey);

    const filtered = await prisma.transaction.findMany({
      where: {
        userId,
        ...(start ? { date: { gte: start } } : {}),
        ...(q.bank && q.bank !== "All" ? { bank: q.bank } : {}),
      },
      include: { theme: true },
    });

    let income = 0;
    let expense = 0;
    let saved = 0;
    const byTheme = new Map<string, { label: string; color: string; total: number }>();
    const byBank = new Map<string, number>();

    for (const t of filtered) {
      // Amounts arrive in whatever currency the bank notification used (PRD 6.5) —
      // convert to the user's home currency before summing so a Naira transaction
      // can't dwarf everything else for a user who reports in GBP (or vice versa).
      const amt = toHomeCurrency(Number(t.amount), t.currency, homeCurrency);
      if (t.type === "income") income += amt;
      else expense += Math.abs(amt);

      if (t.theme.label === "Savings & investments") saved += Math.abs(amt);

      if (t.type === "expense") {
        const cur = byTheme.get(t.themeId) ?? { label: t.theme.label, color: t.theme.color, total: 0 };
        cur.total += Math.abs(amt);
        byTheme.set(t.themeId, cur);

        byBank.set(t.bank, (byBank.get(t.bank) ?? 0) + Math.abs(amt));
      }
    }

    // Income vs expenses by month uses ALL history, not just the filtered period (PRD 5.2.3).
    const allTxns = await prisma.transaction.findMany({
      where: { userId },
      select: { date: true, amount: true, type: true, currency: true },
    });
    const monthly = new Map<string, { income: number; expense: number }>();
    for (const t of allTxns) {
      const key = `${t.date.getFullYear()}-${String(t.date.getMonth() + 1).padStart(2, "0")}`;
      const bucket = monthly.get(key) ?? { income: 0, expense: 0 };
      const amt = toHomeCurrency(Number(t.amount), t.currency, homeCurrency);
      if (t.type === "income") bucket.income += amt;
      else bucket.expense += Math.abs(amt);
      monthly.set(key, bucket);
    }
    const monthlySeries = [...monthly.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, v]) => ({ month: key, income: Math.round(v.income), expense: Math.round(v.expense) }));

    const themeBreakdown = [...byTheme.values()]
      .sort((a, b) => b.total - a.total)
      .map((t) => ({ label: t.label, color: t.color, total: Math.round(t.total) }));

    const bankBreakdown = [...byBank.entries()]
      .sort(([, a], [, b]) => b - a)
      .map(([bank, total]) => ({ bank, color: bankColor(bank), total: Math.round(total) }));

    res.json({
      homeCurrency,
      metrics: {
        totalIncome: Math.round(income * 100) / 100,
        totalExpenses: Math.round(expense * 100) / 100,
        netBalance: Math.round((income - expense) * 100) / 100,
        savedOrInvested: Math.round(saved * 100) / 100,
      },
      monthlySeries,
      themeBreakdown,
      bankBreakdown,
    });
  })
);
