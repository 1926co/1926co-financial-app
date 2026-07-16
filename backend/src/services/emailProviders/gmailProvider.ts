import { EmailProvider } from "./types";
import { env } from "../../config/env";

/**
 * Real Gmail integration checklist (not implemented — no credentials in this
 * environment, per project setup):
 *
 * 1. OAuth: request scope `https://www.googleapis.com/auth/gmail.readonly`
 *    ONLY. Never request `gmail.modify` or `gmail.send`.
 * 2. `scanForNewEmails`: use `users.history.list` with the stored
 *    `historyId` cursor (or `users.messages.list` with a `from:` query
 *    against the bank sender allowlist for the very first sync). Fetch each
 *    message with `users.messages.get` (format=full) and hand the decoded
 *    subject/body to the shared parsing engine — do not duplicate parsing
 *    logic per provider.
 * 3. `watch`: call `users.watch` with a Cloud Pub/Sub topic, and expose a
 *    webhook route (see routes/sync.routes.ts) that Pub/Sub pushes to;
 *    translate each push into `onNewEmail`. Gmail watch subscriptions expire
 *    after 7 days — renew on a schedule.
 * 4. Store `historyId` in `LinkedEmailAccount.syncCursor` after every scan.
 */
export const gmailProvider: EmailProvider = {
  type: "gmail",

  async scanForNewEmails() {
    if (!env.google.clientId) {
      throw new Error(
        "Gmail provider is not configured. Set GOOGLE_CLIENT_ID/GOOGLE_CLIENT_SECRET and implement the " +
          "googleapis calls described in gmailProvider.ts, or link this account as 'mock' for local dev."
      );
    }
    // TODO: implement with googleapis (see checklist above).
    throw new Error("Gmail provider is configured but not yet implemented.");
  },
};
