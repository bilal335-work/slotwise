import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { createStripeDepositIntent, isStripeConfigured } from "@/lib/payments";

const intentSchema = z.object({
  serviceId: z.string().min(1),
  customerEmail: z.string().email("Please enter a valid email address."),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  if (!isStripeConfigured()) {
    return NextResponse.json(
      { error: "Stripe test keys aren't configured. Demo Payment Mode is active." },
      { status: 400 }
    );
  }

  const { slug } = await params;
  const body = await request.json();
  const parsed = intentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid payment request." },
      { status: 400 }
    );
  }

  const business = await prisma.business.findUnique({ where: { slug } });
  if (!business) {
    return NextResponse.json({ error: "Business not found." }, { status: 404 });
  }

  const service = await prisma.service.findFirst({
    where: { id: parsed.data.serviceId, businessId: business.id, isActive: true },
  });
  if (!service) {
    return NextResponse.json({ error: "Service not found." }, { status: 404 });
  }

  if (service.depositCents <= 0) {
    return NextResponse.json(
      { error: "This service doesn't require a deposit." },
      { status: 400 }
    );
  }

  try {
    const intent = await createStripeDepositIntent({
      amountCents: service.depositCents,
      currency: business.currency,
      customerEmail: parsed.data.customerEmail,
      businessName: business.name,
      serviceName: service.name,
    });
    return NextResponse.json(intent);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not initialize deposit payment.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
