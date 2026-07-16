import { env } from "../config/env";

export interface CheckoutSession {
  url: string;
  isMock: boolean;
}

/**
 * Real implementation checklist:
 *
 * 1. `npm install stripe`, instantiate with `env.stripe.secretKey`.
 * 2. Create a Checkout Session in `subscription` mode with
 *    `line_items: [{ price: env.stripe.priceIdPro, quantity: 1 }]`,
 *    `client_reference_id: userId`, and success/cancel URLs back into the app.
 * 3. Add a webhook route (`POST /api/billing/webhook`, raw body, verified
 *    with `env.stripe.webhookSecret`) that:
 *      - on `checkout.session.completed` → set `user.planTier = 'pro'`
 *      - on `customer.subscription.deleted` / payment failure → set back to 'free'
 * 4. Never flip `planTier` directly from the client-facing "upgrade" route in
 *    production — only the webhook (server-to-server, signature-verified)
 *    should do that. The stub below flips it directly purely so the rest of
 *    the app is demoable without a Stripe account.
 */
export async function createCheckoutSession(userId: string): Promise<CheckoutSession> {
  if (!env.stripe.secretKey) {
    return { url: `/mock-checkout?user=${userId}`, isMock: true };
  }
  throw new Error("Stripe secret key is set but real Checkout Session creation is not yet implemented.");
}
