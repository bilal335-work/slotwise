import { NextResponse } from "next/server";
import { DateTime } from "luxon";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";

const settingsSchema = z.object({
  name: z.string().trim().min(2).max(100),
  category: z.string().trim().min(2).max(50),
  description: z.string().trim().max(400),
  address: z.string().trim().max(200),
  phone: z.string().trim().max(40),
  timezone: z.string().trim().min(3).max(80),
  slotIntervalMinutes: z.number().int().min(5).max(60),
  bufferMinutes: z.number().int().min(0).max(60),
  minNoticeMinutes: z.number().int().min(0).max(10080),
  maxAdvanceDays: z.number().int().min(1).max(180),
  cancellationWindowHours: z.number().int().min(0).max(168),
});

export async function PATCH(request: Request) {
  const user = await getSessionUser();
  if (!user?.business) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }

  const body = await request.json();
  const parsed = settingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid business settings." },
      { status: 400 }
    );
  }

  if (!DateTime.local().setZone(parsed.data.timezone).isValid) {
    return NextResponse.json(
      { error: "Please choose a valid IANA timezone (like America/Los_Angeles)." },
      { status: 400 }
    );
  }

  const business = await prisma.business.update({
    where: { id: user.business.id },
    data: parsed.data,
  });

  return NextResponse.json({ business });
}
