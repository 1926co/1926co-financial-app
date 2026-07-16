# Finance Tracker

Email-notification-based personal finance tracker. Reads bank notification emails
(read-only), parses transactions, groups them into themes, and shows an analysed
dashboard. Two tiers: Free (weekly/manual sync, 2 accounts) and Pro (live tracking,
unlimited accounts, AI insights placeholder, export).

This repo is a **real, runnable scaffold** for Phase 1 of the spec — not a mockup.
Email providers (Gmail/Outlook/Yahoo) and Stripe are wired behind clean interfaces
and shipped with a **mock provider** so the whole flow (link account → sync →
parse → theme → dashboard) works end-to-end today, with zero external
credentials. Swapping in real OAuth/Stripe later is a matter of implementing one
interface each — see "Going to production" below.

## Stack

- **Backend**: Node.js + TypeScript + Express + Prisma + PostgreSQL
- **Frontend**: React + TypeScript + Vite (design lifted from the original prototype)
- **Billing**: Stripe (stubbed — see `stripeService.ts`)
- **Email**: provider-registry pattern (`mock`, `gmail`, `outlook`, `imap` stubs)

## Project layout

```
finance-tracker/
  backend/            Express API, Prisma schema, parsing/theme engines, sync service
  frontend/            React app (Setup, Dashboard, Themes, Transactions, Add-from-email)
  docker-compose.yml   Postgres for local dev
```

## Running it locally

### 1. Database

```bash
docker compose up -d db
```

### 2. Backend

```bash
cd backend
cp .env.example .env
npm install
npx prisma migrate dev --name init
npx prisma db seed
npm run dev
```

API runs on `http://localhost:4000`.

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

App runs on `http://localhost:5173` and talks to the API at `http://localhost:4000`
(configurable via `VITE_API_URL` in `frontend/.env`).

### 4. Try it

- Sign up (`/api/auth/signup`) — this starts your 3-month trial automatically.
- In **Setup**, link an email account. Every account you link in dev defaults to
  the `mock` provider, which ships 30 canned bank-notification emails so you get
  a populated dashboard immediately (no real inbox needed).
- Hit **Update report now** to trigger a manual sync (Free tier), or upgrade to
  Pro to see live tracking (the mock provider "pushes" one new email every ~20s
  over SSE so you can watch the dashboard update without touching anything).

## Core design decisions (why it's built this way)

- **Read-only, enforced twice.** The OAuth scopes requested (see
  `gmailProvider.ts` / `outlookProvider.ts`) are read-only at the API level, and
  the `EmailProvider` interface itself has no `send`/`delete`/`modify` methods —
  so even a bug in a future provider implementation has no code path to abuse
  broader access.
- **Parsing is a registry, not one big regex blob.** `bankRegistry.ts` maps a
  sender/body matcher to an extractor per bank. The generic regex extractor from
  the spec is the fallback (`genericExtractor`), used when no bank-specific
  extractor claims the email. Add a new bank by adding one registry entry.
- **Theming is data, not code.** Themes + keywords live in the DB per user, so
  the UI's keyword editor is the same mechanism the sync engine uses — no
  separate "admin" keyword list to keep in sync.
- **Dedup is structural, not a cache.** Every transaction has a
  `(userId, fingerprint)` unique constraint at the DB level. A duplicate insert
  from a re-scanned email fails at the DB, not by hoping application logic
  caught it first.
- **`themeLocked` protects manual work.** Editing a description re-runs
  auto-assignment; manually reassigning a theme sets `themeLocked = true` so a
  later "re-assign all" never silently undoes a user's correction.
- **Plan gating lives in one place** (`planService.ts` + `middleware/planGate.ts`),
  not scattered `if (user.plan === 'pro')` checks across routes.

## Going to production

| Piece | Stub today | Real implementation |
|---|---|---|
| Gmail | `gmailProvider.ts` returns mock data | Implement `googleapis` Gmail API calls using `gmail.readonly` scope (already the scope requested in the OAuth stub) + Pub/Sub `watch()` for live tracking |
| Outlook | `outlookProvider.ts` stub | Microsoft Graph `Mail.Read` + Graph change-notification webhooks |
| Yahoo/IMAP | `imapProvider.ts` stub | `imapflow` with IDLE for live tracking, polling otherwise |
| Stripe | `stripeService.ts` returns a fake checkout URL | Real Stripe Checkout + webhook handler that flips `planTier` on `checkout.session.completed` / cancels on subscription-deleted |
| Auth | Email + password, JWT | Fine to keep, or swap for the OAuth provider's identity if you want "sign in with Google" to double as the email link |
| Token storage | Plaintext placeholder column | Encrypt `oauthRefreshTokenEnc` at rest (e.g. `libsodium` or KMS-backed envelope encryption) before this goes anywhere near real tokens |

Nothing in the frontend or the sync/theme/parsing engines needs to change when
you swap providers — they only ever talk to the `EmailProvider` interface.
