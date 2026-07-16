import { Router } from "express";
import { prisma } from "../db/prisma";
import { asyncHandler } from "../utils/asyncHandler";
import { requireAuth } from "../middleware/auth";
import { requirePro } from "../middleware/planGate";
import { runSyncForUser, startLiveTracking, stopLiveTracking, syncEvents } from "../services/syncService";

export const syncRouter = Router();
syncRouter.use(requireAuth);

/** Manual "Update report now" (Free tier's on-demand re-scan, PRD 5.1.2). Works on any plan. */
syncRouter.post(
  "/update",
  asyncHandler(async (req, res) => {
    const outcome = await runSyncForUser(req.user!.id);
    res.json({ outcome, lastUpdated: new Date().toISOString() });
  })
);

/**
 * Server-Sent Events stream for Pro's live tracking. Opening the stream
 * starts a `watch()` subscription on every linked account for this user;
 * closing it (client disconnect) tears them down again.
 */
syncRouter.get(
  "/stream",
  requirePro,
  asyncHandler(async (req, res) => {
    const userId = req.user!.id;
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders?.();

    const accounts = await prisma.linkedEmailAccount.findMany({ where: { userId } });
    for (const account of accounts) {
      await startLiveTracking(account);
    }

    const listener = (payload: unknown) => {
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    };
    syncEvents.on(`transactions:${userId}`, listener);

    // Keep-alive ping so intermediary proxies don't close an idle connection.
    const heartbeat = setInterval(() => res.write(": ping\n\n"), 15_000);

    req.on("close", () => {
      clearInterval(heartbeat);
      syncEvents.off(`transactions:${userId}`, listener);
      for (const account of accounts) stopLiveTracking(account.id);
    });
  })
);
