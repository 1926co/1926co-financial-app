import { EmailProvider } from "./types";
import { env } from "../../config/env";

/**
 * Real Outlook/Microsoft Graph integration checklist:
 *
 * 1. OAuth: request scope `Mail.Read` ONLY.
 * 2. `scanForNewEmails`: use Graph delta queries
 *    (`GET /me/mailFolders/inbox/messages/delta`) with the stored delta link
 *    as cursor; filter to the bank sender allowlist client-side or via
 *    `$filter=from/emailAddress/address in (...)`.
 * 3. `watch`: create a Graph subscription (webhook) on the inbox resource;
 *    expose a webhook route that Graph POSTs change notifications to, and
 *    translate each into `onNewEmail`. Subscriptions expire (max ~3 days for
 *    mail) — renew on a schedule.
 * 4. Store the delta token in `LinkedEmailAccount.syncCursor`.
 */
export const outlookProvider: EmailProvider = {
  type: "outlook",

  async scanForNewEmails() {
    if (!env.microsoft.clientId) {
      throw new Error(
        "Outlook provider is not configured. Set MS_CLIENT_ID/MS_CLIENT_SECRET and implement the Microsoft " +
          "Graph calls described in outlookProvider.ts, or link this account as 'mock' for local dev."
      );
    }
    throw new Error("Outlook provider is configured but not yet implemented.");
  },
};
