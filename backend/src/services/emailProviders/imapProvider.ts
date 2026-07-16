import { EmailProvider } from "./types";

/**
 * Real Yahoo/other-IMAP integration checklist:
 *
 * 1. Auth: prefer OAuth where the provider supports it (Yahoo does); fall
 *    back to an IMAP app password for generic "Other (IMAP)" accounts.
 *    Either way, connect read-only — never issue IMAP STORE/EXPUNGE/COPY.
 * 2. `scanForNewEmails`: use `imapflow`, `SEARCH` since the last synced UID
 *    (stored as `syncCursor`), restricted to the bank sender allowlist.
 * 3. `watch`: use IMAP IDLE for near-real-time push where the server
 *    supports it; otherwise poll on a short interval (e.g. 60s) as the
 *    "live tracking" mechanism for this provider.
 */
export const imapProvider: EmailProvider = {
  type: "imap",

  async scanForNewEmails() {
    throw new Error(
      "IMAP provider is not implemented yet. Implement with imapflow per the checklist in imapProvider.ts, " +
        "or link this account as 'mock' for local dev."
    );
  },
};
