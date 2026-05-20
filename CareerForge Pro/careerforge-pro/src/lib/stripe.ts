import Stripe from "stripe";

const key = process.env.STRIPE_SECRET_KEY;
if (!key) {
  // Avoid throwing during build for routes that don't touch Stripe.
  // Runtime route handlers will fail fast if Stripe is needed without a key.
  // eslint-disable-next-line no-console
  console.warn("STRIPE_SECRET_KEY is not set");
}

export const stripe = new Stripe(key ?? "sk_test_placeholder", {
  apiVersion: "2026-04-22.dahlia",
  typescript: true,
});

export const STRIPE_PRICES = {
  proMonthly: process.env.STRIPE_PRICE_PRO_MONTHLY ?? "",
  proAnnual: process.env.STRIPE_PRICE_PRO_ANNUAL ?? "",
} as const;

