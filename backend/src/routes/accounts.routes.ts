import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db/prisma";
import { asyncHandler } from "../utils/asyncHandler";
import { requireAuth } from "../middleware/auth";
import { HttpError } from "../middleware/errorHandler";
import { getPlanStatus } from "../services/planService";
import { runSyncForAccount, stopLiveTracking } from "../services/syncService";

export const accountsRouter = Router();
accountsRouter.use(requireAuth);

const BANK_COLORS: Record<string, string> = {
  gmail: "#E24B4A",
  outlook: "#185FA5",
  yahoo: "#7F77DD",
  imap: "#888780",
  mock: "#1D9E75",
};

accountsRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const accounts = await prisma.linkedEmailAccount.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: "asc" },
    });
    res.json({ accounts });
  })
);

const createAccountSchema = z.object({
  provider: z.enum(["gmail", "outlook", "yahoo", "imap", "mock"]),
  label: z.string().min(1),
  address: z.string().email(),
});

accountsRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const user = req.user!;
    const body = createAccountSchema.parse(req.body);

    const plan = getPlanStatus(user);
    const currentCount = await prisma.linkedEmailAccount.count({ where: { userId: user.id } });
    if (plan.limits.maxLinkedAccounts !== null && currentCount >= plan.limits.maxLinkedAccounts) {
      throw new HttpError(
        403,
        `Free plan supports up to ${plan.limits.maxLinkedAccounts} linked accounts. Upgrade to Pro to add more.`
      );
    }

    const account = await prisma.linkedEmailAccount.create({
      data: {
        userId: user.id,
        provider: body.provider,
        address: body.address,
        label: body.label,
        color: BANK_COLORS[body.provider] ?? "#888780",
      },
    });

    // "After successful connection... an initial inbox scan begins" (PRD 5.1.4).
    // Real providers (gmail/outlook/imap) will throw until configured — surface
    // that as a connected-but-errored account rather than failing the link.
    try {
      await runSyncForAccount(account);
    } catch (err) {
      await prisma.linkedEmailAccount.update({ where: { id: account.id }, data: { status: "error" } });
      console.error(`Initial sync failed for account ${account.id}:`, err);
    }

    const fresh = await prisma.linkedEmailAccount.findUnique({ where: { id: account.id } });
    res.status(201).json({ account: fresh });
  })
);

accountsRouter.post(
  "/:id/sync",
  asyncHandler(async (req, res) => {
    const account = await prisma.linkedEmailAccount.findFirst({
      where: { id: req.params.id, userId: req.user!.id },
    });
    if (!account) throw new HttpError(404, "Account not found");
    const outcome = await runSyncForAccount(account);
    res.json({ outcome });
  })
);

accountsRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const account = await prisma.linkedEmailAccount.findFirst({
      where: { id: req.params.id, userId: req.user!.id },
    });
    if (!account) throw new HttpError(404, "Account not found");
    stopLiveTracking(account.id);
    await prisma.linkedEmailAccount.delete({ where: { id: account.id } });
    res.status(204).send();
  })
);
