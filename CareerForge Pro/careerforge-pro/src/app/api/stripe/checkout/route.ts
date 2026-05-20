import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { stripe, STRIPE_PRICES } from "@/lib/stripe";

const BodySchema = z.object({
  plan: z.enum(["pro_monthly", "pro_annual"]),
});

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  const email = session?.user?.email;
  if (!email) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const json = await req.json().catch(() => null);
  const parsed = BodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const priceId =
    parsed.data.plan === "pro_monthly"
      ? STRIPE_PRICES.proMonthly
      : STRIPE_PRICES.proAnnual;

  if (!priceId) {
    return NextResponse.json(
      { error: "missing_price_id" },
      { status: 500 },
    );
  }

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  const checkout = await stripe.checkout.sessions.create({
    mode: "subscription",
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: `${baseUrl}/dashboard?upgraded=true`,
    cancel_url: `${baseUrl}/pricing`,
    customer_email: email,
    metadata: {
      userId: "",
      email,
    },
    allow_promotion_codes: true,
  });

  return NextResponse.json({ url: checkout.url });
}

