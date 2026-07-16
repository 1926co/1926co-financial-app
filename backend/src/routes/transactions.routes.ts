import { Router } from "express";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "../db/prisma";
import { asyncHandler } from "../utils/asyncHandler";
import { requireAuth } from "../middleware/auth";
import { HttpError } from "../middleware/errorHandler";
import { autoAssignTheme } from "../services/themeEngine";
import { computeFingerprint } from "../services/fingerprint";
import { periodStartDate, PeriodKey } from "../services/periods";

export const transactionsRouter = Router();
transactionsRouter.use(requireAuth);

const listQuerySchema = z.object({
  period: z.enum(["week", "month", "3month", "all"]).optional().default("month"),
  bank: z.string().optional(),
  type: z.enum(["income", "expense"]).optional(),
  themeId: z.string().optional(),
});

function buildWhere(userId: string, q: z.infer<typeof listQuerySchema>): Prisma.TransactionWhereInput {
  const where: Prisma.TransactionWhereInput = { userId };
  const start = periodStartDate(q.period as PeriodKey);
  if (start) where.date = { gte: start };
  if (q.bank && q.bank !== "All") where.bank = q.bank;
  if (q.type) where.type = q.type;
  if (q.themeId && q.themeId !== "All") where.themeId = q.themeId;
  return where;
}

transactionsRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const q = listQuerySchema.parse(req.query);
    const transactions = await prisma.transaction.findMany({
      where: buildWhere(req.user!.id, q),
      include: { theme: true },
      orderBy: { date: "desc" },
    });
    res.json({ transactions });
  })
);

const createTxnSchema = z.object({
  date: z.string(), // YYYY-MM-DD
  description: z.string().min(1),
  amount: z.number(),
  type: z.enum(["income", "expense"]),
  bank: z.string().min(1),
  themeId: z.string().optional(),
});

transactionsRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const userId = req.user!.id;
    const body = createTxnSchema.parse(req.body);
    const signedAmount = body.type === "income" ? Math.abs(body.amount) : -Math.abs(body.amount);

    let themeId = body.themeId;
    let themeLocked = Boolean(body.themeId);
    if (!themeId) {
      const themes = await prisma.theme.findMany({ where: { userId } });
      themeId = autoAssignTheme(body.description, themes).id;
      themeLocked = false;
    }

    const fingerprint = computeFingerprint({
      bank: body.bank,
      amount: signedAmount,
      date: body.date,
      description: body.description,
    });

    try {
      const txn = await prisma.transaction.create({
        data: {
          userId,
          date: new Date(body.date),
          description: body.description,
          amount: new Prisma.Decimal(signedAmount),
          type: body.type,
          bank: body.bank,
          themeId,
          themeLocked,
          fingerprint,
          source: "manual",
        },
        include: { theme: true },
      });
      res.status(201).json({ transaction: txn });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        throw new HttpError(409, "An identical transaction already exists");
      }
      throw err;
    }
  })
);

const updateTxnSchema = z.object({
  date: z.string().optional(),
  description: z.string().min(1).optional(),
  amount: z.number().optional(),
  type: z.enum(["income", "expense"]).optional(),
  bank: z.string().min(1).optional(),
  themeId: z.string().optional(),
});

transactionsRouter.patch(
  "/:id",
  asyncHandler(async (req, res) => {
    const userId = req.user!.id;
    const body = updateTxnSchema.parse(req.body);
    const existing = await prisma.transaction.findFirst({ where: { id: req.params.id, userId } });
    if (!existing) throw new HttpError(404, "Transaction not found");

    const type = body.type ?? existing.type;
    let amount = existing.amount;
    if (body.amount !== undefined) {
      // "Editing an amount keeps the income/expense sign consistent with the row's type" (PRD 5.4.3)
      amount = new Prisma.Decimal(type === "income" ? Math.abs(body.amount) : -Math.abs(body.amount));
    }

    let themeId = existing.themeId;
    let themeLocked = existing.themeLocked;
    if (body.themeId) {
      // Manual reassignment overrides and locks (PRD 5.3.2 / 8.3).
      themeId = body.themeId;
      themeLocked = true;
    } else if (body.description) {
      // "Editing a description re-runs theme auto-assignment for that row" (PRD 5.4.3) —
      // unless the user had previously locked this row manually.
      if (!existing.themeLocked) {
        const themes = await prisma.theme.findMany({ where: { userId } });
        themeId = autoAssignTheme(body.description, themes).id;
      }
    }

    const updated = await prisma.transaction.update({
      where: { id: existing.id },
      data: {
        date: body.date ? new Date(body.date) : undefined,
        description: body.description,
        amount,
        type,
        bank: body.bank,
        themeId,
        themeLocked,
      },
      include: { theme: true },
    });

    res.json({ transaction: updated });
  })
);

transactionsRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const existing = await prisma.transaction.findFirst({ where: { id: req.params.id, userId: req.user!.id } });
    if (!existing) throw new HttpError(404, "Transaction not found");
    await prisma.transaction.delete({ where: { id: existing.id } });
    res.status(204).send();
  })
);
