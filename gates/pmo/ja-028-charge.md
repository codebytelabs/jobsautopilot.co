# JA-028 checkout session

## Summary

Checkout now creates a real Stripe Checkout Session when `STRIPE_SECRET_KEY` is set. Without the secret, the route keeps the offline `{ session, live: false }` response and never instantiates Stripe. `createStripeCheckoutSession` uses `stripeCheckoutModeForPlan`: `sprint_30d` and `pass_90d` stay `payment`, `pro_monthly` stays `subscription`. Sessions include USD line items, `metadata.plan_id` / `metadata.user_id`, and redirect URLs from `NEXT_PUBLIC_APP_URL`. Vitest mocks `checkout.sessions.create`; no live Stripe network calls in tests.

## Gate G1

- [x] G1: Billing tests still pass and a Stripe session is created only when the secret is present
  CHECK: `pnpm --filter @ja/web exec vitest run __tests__/billing --passWithNoTests`
  EXPECT: passed
  EVIDENCE: parent re-run `Tests 10 passed (10)`. Secret unset does not call Stripe. Sprint session mode is payment. No card is charged. Razorpay stays live false.