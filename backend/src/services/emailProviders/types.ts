/**
 * Read-only by construction: this interface has no send/delete/modify/label
 * method. A provider implementation literally cannot expose write access
 * through this contract, regardless of what scopes someone accidentally
 * requests during OAuth setup.
 */

export interface RawCandidateEmail {
  messageId: string;
  senderAddress: string;
  subject: string;
  body: string;
  receivedAt: Date;
}

export interface SyncResult {
  emails: RawCandidateEmail[];
  /** Opaque cursor to persist and pass into the next call (historyId / delta token / UID). */
  nextCursor: string | null;
}

export interface EmailProvider {
  readonly type: "gmail" | "outlook" | "yahoo" | "imap" | "mock";

  /**
   * Scan for new candidate bank-notification emails since `cursor`.
   * Used by weekly sync, manual sync, and as the initial backfill for live tracking.
   */
  scanForNewEmails(params: { accountId: string; address: string; cursor: string | null }): Promise<SyncResult>;

  /**
   * Optional: start push-based live tracking (Gmail watch / Graph subscription / IMAP IDLE).
   * `onNewEmail` is invoked as new mail arrives. Returns an unsubscribe function.
   * Providers that don't support push can omit this and rely on short-interval polling instead.
   */
  watch?(params: {
    accountId: string;
    address: string;
    onNewEmail: (email: RawCandidateEmail) => void;
  }): Promise<() => void>;
}
