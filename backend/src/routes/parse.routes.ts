import { Router } from "express";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "../db/prisma";
import { asyncHandler } from "../utils/asyncHandler";
import { requireAuth } from "../middleware/auth";
import { HttpError } from "../middleware/errorHandler";
import { parsePastedEmailText } from "../services/parsingEngine";
import { computeFingerprint } from "../services/fingerprint";
import { autoAssignTheme } from "../services/themeEngine";

export const parseRouter = Router();
parseRouter.use(requireAuth);

const bodySchema = z.object({ text: z.string().min(1) });

parseRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const userId = req.user!.id;
    const { text } = bodySchema.parse(req.body);

    const parsed = parsePastedEmailText(text);
    if (!parsed) {
      throw new HttpError(422, "Could not detect an amount. Make sure the email contains £, $, or ₦.");
    }

    const themes = await prisma.theme.findMany({ where: { userId } });
    const theme = autoAssignTheme(parsed.description, themes);
    const fingerprint = computeFingerprint({
      bank: parsed.bank,
      amount: parsed.amount,
      date: parsed.date,
      description: parsed.description,
    });

    try {
      const txn = await prisma.transaction.create({
        data: {
          userId,
          date: new Date(parsed.date),
          description: parsed.description,
          amount: new Prisma.Decimal(parsed.amount),
          currency: parsed.currency,
          type: parsed.type,
          bank: parsed.bank,
          themeId: theme.id,
          fingerprint,
          source: "paste",
        },
        include: { theme: true },
      });
      res.status(201).json({ transaction: txn });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        throw new HttpError(409, "This transaction has already been added");
      }
      throw err;
    }
  })
);
