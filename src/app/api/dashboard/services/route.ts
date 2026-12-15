import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";

const serviceSchema = z.object({
  name: z.string().trim().min(2, "Please enter a service name.").max(80),
  description: z.string().trim().max(300).default(""),
  durationMinutes: z.number().int().min(10).max(360),
  priceCents: z.number().int().min(0).max(500000),
  depositCents: z.number().int().min(0).max(500000),
});

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user?.business) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }

  const body = await request.json();
  const parsed = serviceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid service details." },
      { status: 400 }
    );
  }

  if (parsed.data.depositCents > parsed.data.priceCents) {
    return NextResponse.json(
      { error: "Deposit can't be larger than the service price." },
      { status: 400 }
    );
  }

  const count = await prisma.service.count({
    where: { businessId: user.business.id },
  });

  const service = await prisma.service.create({
    data: {
      businessId: user.business.id,
      name: parsed.data.name,
      description: parsed.data.description,
      durationMinutes: parsed.data.durationMinutes,
      priceCents: parsed.data.priceCents,
      depositCents: parsed.data.depositCents,
      sortOrder: count + 1,
    },
  });

  return NextResponse.json({ service }, { status: 201 });
}
