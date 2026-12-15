import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";

const hhmmRegex = /^\d{2}:\d{2}$/;
const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

const updateStaffSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  roleTitle: z.string().trim().min(2).max(60).optional(),
  bio: z.string().trim().max(300).optional(),
  isActive: z.boolean().optional(),
  workingHours: z
    .array(
      z.object({
        dayOfWeek: z.number().int().min(0).max(6),
        isWorking: z.boolean(),
        startTime: z.string().regex(hhmmRegex),
        endTime: z.string().regex(hhmmRegex),
      })
    )
    .optional(),
  breaks: z
    .array(
      z.object({
        dayOfWeek: z.number().int().min(0).max(6).nullable(),
        label: z.string().trim().min(1).max(60),
        startTime: z.string().regex(hhmmRegex),
        endTime: z.string().regex(hhmmRegex),
      })
    )
    .optional(),
  daysOff: z
    .array(
      z.object({
        date: z.string().regex(dateRegex),
        reason: z.string().trim().min(1).max(80),
      })
    )
    .optional(),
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
  const existing = await prisma.staffMember.findFirst({
    where: { id, businessId: user.business.id },
  });
  if (!existing) {
    return NextResponse.json({ error: "Staff member not found." }, { status: 404 });
  }

  const body = await request.json();
  const parsed = updateStaffSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid staff schedule." },
      { status: 400 }
    );
  }

  const updated = await prisma.$transaction(async (tx) => {
    await tx.staffMember.update({
      where: { id: existing.id },
      data: {
        ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
        ...(parsed.data.roleTitle !== undefined ? { roleTitle: parsed.data.roleTitle } : {}),
        ...(parsed.data.bio !== undefined ? { bio: parsed.data.bio } : {}),
        ...(parsed.data.isActive !== undefined ? { isActive: parsed.data.isActive } : {}),
      },
    });

    if (parsed.data.workingHours) {
      for (const hour of parsed.data.workingHours) {
        await tx.staffWorkingHour.upsert({
          where: {
            staffId_dayOfWeek: {
              staffId: existing.id,
              dayOfWeek: hour.dayOfWeek,
            },
          },
          update: {
            isWorking: hour.isWorking,
            startTime: hour.startTime,
            endTime: hour.endTime,
          },
          create: {
            staffId: existing.id,
            dayOfWeek: hour.dayOfWeek,
            isWorking: hour.isWorking,
            startTime: hour.startTime,
            endTime: hour.endTime,
          },
        });
      }
    }

    if (parsed.data.breaks) {
      await tx.staffBreak.deleteMany({ where: { staffId: existing.id } });
      if (parsed.data.breaks.length > 0) {
        await tx.staffBreak.createMany({
          data: parsed.data.breaks.map((b) => ({
            staffId: existing.id,
            dayOfWeek: b.dayOfWeek,
            label: b.label,
            startTime: b.startTime,
            endTime: b.endTime,
          })),
        });
      }
    }

    if (parsed.data.daysOff) {
      await tx.staffDayOff.deleteMany({ where: { staffId: existing.id } });
      if (parsed.data.daysOff.length > 0) {
        await tx.staffDayOff.createMany({
          data: parsed.data.daysOff.map((d) => ({
            staffId: existing.id,
            date: d.date,
            reason: d.reason,
          })),
        });
      }
    }

    return tx.staffMember.findUnique({
      where: { id: existing.id },
      include: {
        workingHours: { orderBy: { dayOfWeek: "asc" } },
        breaks: true,
        daysOff: { orderBy: { date: "asc" } },
      },
    });
  });

  return NextResponse.json({ staff: updated });
}
