import { Router } from "express";
import { prisma } from "../db/prisma";
import { asyncHandler } from "../utils/asyncHandler";
import { requireAuth } from "../middleware/auth";
import { HttpError } from "../middleware/errorHandler";
import { getPlanStatus } from "../services/planService";
import { createCheckoutSession } from "../services/stripeService";
import { stopLiveTracking } from "../services/syncService";

export const billingRouter = Router();
billingRouter.use(requireAuth);

billingRouter.get(
  "/plan",
  asyncHandler(async (req, res) => {
    res.json({ plan: getPlanStatus(req.user!) });
  })
);

billingRouter.post(
  "/upgrade",
  asyncHandler(async (req, res) => {
    // Pro is only purchasable once the 90-day trial has run its course —
    // during the trial every Free-tier feature is already available, so
    // there's nothing to upsell yet (product decision, not a Stripe limit).
    const status = getPlanStatus(req.user!);
    if (status.trialActive) {
      throw new HttpError(403, "Upgrading to Pro is available once your free trial ends.");
    }

    const session = await createCheckoutSession(req.user!.id);

    // Real flow: return `session.url` to the client to redirect to Stripe
    // Checkout, and let the webhook flip `planTier` on completion (see
    // stripeService.ts). Since Stripe isn't configured, flip it directly here
    // so the rest of the app is demoable end-to-end.
    if (session.isMock) {
      const user = await prisma.user.update({ where: { id: req.user!.id }, data: { planTier: "pro" } });
      return res.json({ checkoutUrl: session.url, plan: getPlanStatus(user) });
    }

    res.json({ checkoutUrl: session.url });
  })
);

billingRouter.post(
  "/downgrade",
  asyncHandler(async (req, res) => {
    const accounts = await prisma.linkedEmailAccount.findMany({ where: { userId: req.user!.id } });
    for (const account of accounts) stopLiveTracking(account.id);

    const user = await prisma.user.update({ where: { id: req.user!.id }, data: { planTier: "free" } });
    res.json({ plan: getPlanStatus(user) });
  })
);
