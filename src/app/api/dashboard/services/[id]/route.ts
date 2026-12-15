import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";

const patchServiceSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  description: z.string().trim().max(300).optional(),
  durationMinutes: z.number().int().min(10).max(360).optional(),
  priceCents: z.number().int().min(0).max(500000).optional(),
  depositCents: z.number().int().min(0).max(500000).optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user?.business) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }

  const { id } = await params;
  const existing = await prisma.service.findFirst({
    where: { id, businessId: user.business.id },
  });
  if (!existing) {
    return NextResponse.json({ error: "Service not found." }, { status: 404 });
  }

  const body = await request.json();
  const parsed = patchServiceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid service update." },
      { status: 400 }
    );
  }

  const nextPrice = parsed.data.priceCents ?? existing.priceCents;
  const nextDeposit = parsed.data.depositCents ?? existing.depositCents;
  if (nextDeposit > nextPrice) {
    return NextResponse.json(
      { error: "Deposit can't be larger than the service price." },
      { status: 400 }
    );
  }

  const service = await prisma.service.update({
    where: { id: existing.id },
    data: parsed.data,
  });

  return NextResponse.json({ service });
}
