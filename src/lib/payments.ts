import crypto from "node:crypto";
import Stripe from "stripe";

export function isStripeConfigured(): boolean {
  const secret = process.env.STRIPE_SECRET_KEY?.trim() ?? "";
  const publishable = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY?.trim() ?? "";
  return Boolean(secret && publishable && secret.startsWith("sk_") && publishable.startsWith("pk_"));
}

export function getPaymentModeInfo() {
  const stripeEnabled = isStripeConfigured();
  return {
    stripeEnabled,
    mode: stripeEnabled ? ("STRIPE" as const) : ("DEMO" as const),
    label: stripeEnabled ? "Stripe Test Mode" : "Demo Payment Mode",
    publishableKey: stripeEnabled ? process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? null : null,
  };
}

function getStripeClient(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY?.trim();
  if (!key) {
    throw new Error("Stripe secret key is not configured.");
  }
  return new Stripe(key);
}

export interface DepositChargeResult {
  provider: "DEMO" | "STRIPE";
  depositStatus: "HELD_DEMO" | "HELD_STRIPE" | "NONE";
  paymentReference: string;
}

export async function chargeDeposit(params: {
  depositCents: number;
  currency: string;
  customerEmail: string;
  stripePaymentIntentId?: string;
}): Promise<DepositChargeResult> {
  if (params.depositCents <= 0) {
    return {
      provider: isStripeConfigured() ? "STRIPE" : "DEMO",
      depositStatus: "NONE",
      paymentReference: "no_deposit_required",
    };
  }

  if (isStripeConfigured()) {
    if (!params.stripePaymentIntentId) {
      throw new Error("Missing Stripe payment confirmation.");
    }
    const stripe = getStripeClient();
    const intent = await stripe.paymentIntents.retrieve(params.stripePaymentIntentId);
    if (intent.status !== "succeeded") {
      throw new Error("Deposit payment hasn't completed yet.");
    }
    if (intent.amount < params.depositCents) {
      throw new Error("Paid deposit amount doesn't match the service deposit.");
    }
    return {
      provider: "STRIPE",
      depositStatus: "HELD_STRIPE",
      paymentReference: intent.id,
    };
  }

  // Demo mode: record an explicit simulated deposit reference without touching external APIs
  const ref = `demo_dep_${crypto.randomBytes(6).toString("hex")}`;
  return {
    provider: "DEMO",
    depositStatus: "HELD_DEMO",
    paymentReference: ref,
  };
}

export async function refundDeposit(params: {
  paymentProvider: string;
  paymentReference: string;
  depositCents: number;
}): Promise<{ depositStatus: string; note: string }> {
  if (params.depositCents <= 0) {
    return { depositStatus: "NONE", note: "No deposit was collected." };
  }

  if (params.paymentProvider === "STRIPE" && isStripeConfigured() && params.paymentReference.startsWith("pi_")) {
    const stripe = getStripeClient();
    await stripe.refunds.create({ payment_intent: params.paymentReference });
    return {
      depositStatus: "REFUNDED_STRIPE",
      note: "Refund issued through Stripe test mode.",
    };
  }

  return {
    depositStatus: "REFUNDED_DEMO",
    note: "Demo deposit marked refunded (no real card was charged).",
  };
}

export async function createStripeDepositIntent(params: {
  amountCents: number;
  currency: string;
  customerEmail: string;
  businessName: string;
  serviceName: string;
}): Promise<{ clientSecret: string; paymentIntentId: string }> {
  const stripe = getStripeClient();
  const intent = await stripe.paymentIntents.create({
    amount: params.amountCents,
    currency: params.currency.toLowerCase(),
    receipt_email: params.customerEmail,
    description: `${params.businessName} deposit for ${params.serviceName}`,
    automatic_payment_methods: { enabled: true },
  });
  if (!intent.client_secret) {
    throw new Error("Could not create Stripe payment intent.");
  }
  return {
    clientSecret: intent.client_secret,
    paymentIntentId: intent.id,
  };
}
