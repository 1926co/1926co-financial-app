import { EventEmitter } from "events";
import { LinkedEmailAccount, Prisma } from "@prisma/client";
import { prisma } from "../db/prisma";
import { getEmailProvider, RawCandidateEmail } from "./emailProviders";
import { parseBankEmail } from "./parsingEngine";
import { computeFingerprint } from "./fingerprint";
import { autoAssignTheme } from "./themeEngine";

/**
 * Emits `transactions:<userId>` whenever new transactions land, so the SSE
 * route can push updates to the frontend without polling the DB.
 */
export const syncEvents = new EventEmitter();
syncEvents.setMaxListeners(0);

const PRISMA_UNIQUE_CONSTRAINT = "P2002";

async function insertParsedEmail(userId: string, accountId: string | null, raw: RawCandidateEmail): Promise<boolean> {
  const parsed = parseBankEmail({
    senderAddress: raw.senderAddress,
    subject: raw.subject,
    body: raw.body,
    receivedAt: raw.receivedAt,
    messageId: raw.messageId,
  });
  if (!parsed) return false; // couldn't extract an amount — log and skip (PRD: resilience)

  const fingerprint = computeFingerprint({
    bank: parsed.bank,
    amount: parsed.amount,
    date: parsed.date,
    description: parsed.description,
    sourceMessageId: parsed.sourceMessageId,
  });

  const themes = await prisma.theme.findMany({ where: { userId } });
  const theme = autoAssignTheme(parsed.description, themes);

  try {
    await prisma.transaction.create({
      data: {
        userId,
        date: new Date(parsed.date),
        description: parsed.description,
        amount: new Prisma.Decimal(parsed.amount),
        currency: parsed.currency,
        type: parsed.type,
        bank: parsed.bank,
        sourceAccountId: accountId,
        themeId: theme.id,
        fingerprint,
        source: "email",
        sourceMessageId: parsed.sourceMessageId,
      },
    });
    return true;
  } catch (err) {
    // Unique (userId, fingerprint) violation = duplicate email re-scanned. Skip silently (PRD 6.3).
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === PRISMA_UNIQUE_CONSTRAINT) {
      return false;
    }
    // Resilience requirement (PRD 11): one bad email must not break the whole sync.
    console.error("Failed to parse/insert email, skipping:", err);
    return false;
  }
}

export interface SyncOutcome {
  scanned: number;
  inserted: number;
}

/** Runs a single scan cycle for one linked account: weekly, manual, or the initial backfill before live tracking. */
export async function runSyncForAccount(account: LinkedEmailAccount): Promise<SyncOutcome> {
  const provider = getEmailProvider(account.provider);
  const { emails, nextCursor } = await provider.scanForNewEmails({
    accountId: account.id,
    address: account.address,
    cursor: account.syncCursor,
  });

  let inserted = 0;
  for (const email of emails) {
    if (await insertParsedEmail(account.userId, account.id, email)) inserted++;
  }

  await prisma.linkedEmailAccount.update({
    where: { id: account.id },
    data: { syncCursor: nextCursor, lastSyncedAt: new Date(), status: "connected" },
  });

  if (inserted > 0) syncEvents.emit(`transactions:${account.userId}`, { accountId: account.id, inserted });

  return { scanned: emails.length, inserted };
}

/** Runs a manual/weekly sync across every linked account for a user. */
export async function runSyncForUser(userId: string): Promise<SyncOutcome> {
  const accounts = await prisma.linkedEmailAccount.findMany({ where: { userId } });
  let scanned = 0;
  let inserted = 0;
  for (const account of accounts) {
    try {
      const outcome = await runSyncForAccount(account);
      scanned += outcome.scanned;
      inserted += outcome.inserted;
    } catch (err) {
      console.error(`Sync failed for account ${account.id}:`, err);
      await prisma.linkedEmailAccount.update({ where: { id: account.id }, data: { status: "error" } });
    }
  }
  return { scanned, inserted };
}

// --- Live tracking (Pro only) -------------------------------------------
// One active `watch()` subscription per linked account, kept in-process.
// In a multi-instance deployment this belongs in a shared job/queue system
// instead of an in-memory map — flagged here rather than silently ignored.
const liveSubscriptions = new Map<string, () => void>();

export async function startLiveTracking(account: LinkedEmailAccount): Promise<void> {
  if (liveSubscriptions.has(account.id)) return;
  const provider = getEmailProvider(account.provider);
  if (!provider.watch) return; // provider has no push support yet — falls back to polling elsewhere

  const unsubscribe = await provider.watch({
    accountId: account.id,
    address: account.address,
    onNewEmail: async (email) => {
      const wasInserted = await insertParsedEmail(account.userId, account.id, email);
      if (wasInserted) {
        await prisma.linkedEmailAccount.update({ where: { id: account.id }, data: { lastSyncedAt: new Date() } });
        syncEvents.emit(`transactions:${account.userId}`, { accountId: account.id, inserted: 1, live: true });
      }
    },
  });

  liveSubscriptions.set(account.id, unsubscribe);
}

export function stopLiveTracking(accountId: string): void {
  const unsubscribe = liveSubscriptions.get(accountId);
  if (unsubscribe) {
    unsubscribe();
    liveSubscriptions.delete(accountId);
  }
}

export function stopAllLiveTrackingForShutdown(): void {
  for (const unsubscribe of liveSubscriptions.values()) unsubscribe();
  liveSubscriptions.clear();
}
