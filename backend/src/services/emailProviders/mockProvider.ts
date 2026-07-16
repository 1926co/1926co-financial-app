import { randomUUID } from "crypto";
import { EmailProvider, RawCandidateEmail } from "./types";

interface MockTxnSeed {
  bank: string;
  senderAddress: string;
  date: string; // DD Mon YYYY
  amount: number;
  desc: string;
  income?: boolean;
}

// Mirrors the recognised formats from the PRD's "Add from email" reference list,
// across a few months, so a freshly linked mock account renders a populated
// dashboard immediately.
const SEED: MockTxnSeed[] = [
  { bank: "Barclays", senderAddress: "alerts@barclays.co.uk", date: "28 Jun 2026", amount: 4500, desc: "Salary — Tyrus Tech", income: true },
  { bank: "Monzo", senderAddress: "notify@monzo.com", date: "27 Jun 2026", amount: 87.4, desc: "Tesco Superstore" },
  { bank: "Monzo", senderAddress: "notify@monzo.com", date: "26 Jun 2026", amount: 17.99, desc: "Netflix subscription" },
  { bank: "Barclays", senderAddress: "alerts@barclays.co.uk", date: "25 Jun 2026", amount: 65, desc: "Shell Petrol Station" },
  { bank: "Barclays", senderAddress: "alerts@barclays.co.uk", date: "24 Jun 2026", amount: 1200, desc: "Landlord" },
  { bank: "Wise", senderAddress: "notifications@wise.com", date: "22 Jun 2026", amount: 850, desc: "client invoice — Design work", income: true },
  { bank: "Barclays", senderAddress: "alerts@barclays.co.uk", date: "21 Jun 2026", amount: 350, desc: "Barclaycard" },
  { bank: "Monzo", senderAddress: "notify@monzo.com", date: "20 Jun 2026", amount: 34.5, desc: "Uber Eats" },
  { bank: "Barclays", senderAddress: "alerts@barclays.co.uk", date: "19 Jun 2026", amount: 280, desc: "Car loan repayment" },
  { bank: "Barclays", senderAddress: "alerts@barclays.co.uk", date: "18 Jun 2026", amount: 129.99, desc: "Amazon" },
  { bank: "Monzo", senderAddress: "notify@monzo.com", date: "17 Jun 2026", amount: 200, desc: "Moneybox savings pot" },
  { bank: "Monzo", senderAddress: "notify@monzo.com", date: "15 Jun 2026", amount: 50, desc: "PureGym" },
  { bank: "Monzo", senderAddress: "notify@monzo.com", date: "14 Jun 2026", amount: 11.99, desc: "Spotify Premium" },
  { bank: "Wise", senderAddress: "notifications@wise.com", date: "12 Jun 2026", amount: 320, desc: "Dividends", income: true },
  { bank: "Barclays", senderAddress: "alerts@barclays.co.uk", date: "10 Jun 2026", amount: 180, desc: "Council tax" },
  { bank: "Monzo", senderAddress: "notify@monzo.com", date: "08 Jun 2026", amount: 12.8, desc: "Bolt" },
  { bank: "Barclays", senderAddress: "alerts@barclays.co.uk", date: "07 Jun 2026", amount: 89, desc: "ASOS" },
  { bank: "Barclays", senderAddress: "alerts@barclays.co.uk", date: "05 Jun 2026", amount: 4500, desc: "Salary — Tyrus Tech", income: true },
  { bank: "Barclays", senderAddress: "alerts@barclays.co.uk", date: "03 Jun 2026", amount: 400, desc: "Personal loan repayment" },
  { bank: "Monzo", senderAddress: "notify@monzo.com", date: "02 Jun 2026", amount: 64.2, desc: "Sainsbury's" },
  { bank: "UBA", senderAddress: "alerts@uba.com", date: "31 May 2026", amount: 150000, desc: "Airtime purchase" },
  { bank: "GTBank", senderAddress: "alerts@gtbank.com", date: "28 May 2026", amount: 5000, desc: "Airtime purchase" },
  { bank: "Barclays", senderAddress: "alerts@barclays.co.uk", date: "25 May 2026", amount: 1200, desc: "Landlord" },
  { bank: "Wise", senderAddress: "notifications@wise.com", date: "20 May 2026", amount: 500, desc: "client invoice — Writing", income: true },
  { bank: "Monzo", senderAddress: "notify@monzo.com", date: "15 May 2026", amount: 28.5, desc: "Boots pharmacy" },
  { bank: "Barclays", senderAddress: "alerts@barclays.co.uk", date: "10 May 2026", amount: 4500, desc: "Salary — Tyrus Tech", income: true },
  { bank: "Barclays", senderAddress: "alerts@barclays.co.uk", date: "08 May 2026", amount: 3.99, desc: "Apple iCloud+ 200GB" },
  { bank: "Barclays", senderAddress: "alerts@barclays.co.uk", date: "05 May 2026", amount: 420, desc: "Barclaycard" },
  { bank: "Barclays", senderAddress: "alerts@barclays.co.uk", date: "30 Apr 2026", amount: 280, desc: "Car loan repayment" },
  { bank: "Monzo", senderAddress: "notify@monzo.com", date: "25 Apr 2026", amount: 28.7, desc: "Deliveroo" },
];

function buildEmailBody(seed: MockTxnSeed): { subject: string; body: string } {
  const amountStr = seed.bank === "UBA" || seed.bank === "GTBank" ? `NGN ${seed.amount.toLocaleString()}` : `£${seed.amount.toFixed(2)}`;
  if (seed.bank === "UBA" || seed.bank === "GTBank") {
    const kind = seed.income ? "Credit Alert" : "Debit Alert";
    return {
      subject: kind,
      body: `${kind}: ${amountStr} ${seed.income ? "credited to" : "debited from"} account. Desc: ${seed.desc} on ${seed.date}`,
    };
  }
  if (seed.income) {
    return {
      subject: "Payment received",
      body: `You received ${amountStr} from ${seed.desc} on ${seed.date}.`,
    };
  }
  return {
    subject: "Payment notification",
    body: `A payment of ${amountStr} has been made to ${seed.desc} on ${seed.date}.`,
  };
}

const MOCK_EMAILS: RawCandidateEmail[] = SEED.map((seed) => {
  const { subject, body } = buildEmailBody(seed);
  return {
    messageId: `mock-${randomUUID()}`,
    senderAddress: seed.senderAddress,
    subject,
    body,
    receivedAt: new Date(seed.date),
  };
});

// Extra pool used to simulate "new mail arriving" for the live-tracking demo.
const LIVE_POOL: MockTxnSeed[] = [
  { bank: "Monzo", senderAddress: "notify@monzo.com", date: new Date().toDateString(), amount: 6.5, desc: "Costa Coffee" },
  { bank: "Barclays", senderAddress: "alerts@barclays.co.uk", date: new Date().toDateString(), amount: 42.1, desc: "Shell Petrol Station" },
  { bank: "Wise", senderAddress: "notifications@wise.com", date: new Date().toDateString(), amount: 275, desc: "client invoice — Consulting", income: true },
  { bank: "Monzo", senderAddress: "notify@monzo.com", date: new Date().toDateString(), amount: 15.2, desc: "Deliveroo" },
];

export const mockProvider: EmailProvider = {
  type: "mock",

  async scanForNewEmails({ cursor }) {
    // cursor = index into MOCK_EMAILS already delivered. null/undefined = first sync (full backfill).
    const from = cursor ? parseInt(cursor, 10) : 0;
    const emails = MOCK_EMAILS.slice(from);
    return { emails, nextCursor: String(MOCK_EMAILS.length) };
  },

  async watch({ onNewEmail }) {
    // Simulates a Gmail Pub/Sub push or Graph webhook: one new mock email
    // every ~20s so Pro's "live tracking" is visibly different from Free's
    // weekly/manual sync without needing a real inbox.
    let i = 0;
    const interval = setInterval(() => {
      const seed = LIVE_POOL[i % LIVE_POOL.length];
      i++;
      const { subject, body } = buildEmailBody({ ...seed, date: new Date().toDateString() });
      onNewEmail({
        messageId: `mock-live-${randomUUID()}`,
        senderAddress: seed.senderAddress,
        subject,
        body,
        receivedAt: new Date(),
      });
    }, 20_000);

    return () => clearInterval(interval);
  },
};
