import { NextResponse } from "next/server";
import Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const sig = req.headers.get("stripe-signature");
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!sig || !webhookSecret) {
    return NextResponse.json({ error: "missing_webhook_config" }, { status: 400 });
  }

  // Raw body required for signature verification
  const rawBody = await req.text();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, sig, webhookSecret);
  } catch (err) {
    return NextResponse.json({ error: "invalid_signature" }, { status: 400 });
  }

  // Log all events for debugging
  await prisma.stripeEvent.upsert({
    where: { eventId: event.id },
    update: {
      type: event.type,
      payload: event as unknown as object,
      processedAt: new Date(),
    },
    create: {
      eventId: event.id,
      type: event.type,
      payload: event as unknown as object,
      processedAt: new Date(),
    },
  });

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const email = session.customer_email ?? session.metadata?.email ?? null;
        if (!email) break;

        const customerId =
          typeof session.customer === "string" ? session.customer : session.customer?.id;

        // Best-effort: fetch subscription to get current period end
        let subscriptionEndDate: Date | null = null;
        if (typeof session.subscription === "string") {
          const sub = await stripe.subscriptions.retrieve(session.subscription);
          const currentPeriodEnd =
            (sub as unknown as { current_period_end?: number }).current_period_end ??
            (sub as unknown as { data?: { current_period_end?: number } }).data?.current_period_end ??
            null;
          if (typeof currentPeriodEnd === "number") {
            subscriptionEndDate = new Date(currentPeriodEnd * 1000);
          }
        }

        await prisma.user.update({
          where: { email },
          data: {
            subscriptionTier: "pro",
            stripeCustomerId: customerId ?? undefined,
            subscriptionEndDate: subscriptionEndDate ?? undefined,
          },
        });
        break;
      }

      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription;
        const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
        await prisma.user.updateMany({
          where: { stripeCustomerId: customerId },
          data: {
            subscriptionTier: "free",
            subscriptionEndDate: null,
          },
        });
        break;
      }
      default:
        break;
    }
  } catch (err) {
    return NextResponse.json({ error: "handler_failed" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}

