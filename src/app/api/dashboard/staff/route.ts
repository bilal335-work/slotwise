import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";

const createStaffSchema = z.object({
  name: z.string().trim().min(2, "Please enter the staff member's name.").max(80),
  roleTitle: z.string().trim().min(2).max(60).default("Barber"),
  bio: z.string().trim().max(300).default(""),
});

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user?.business) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }

  const body = await request.json();
  const parsed = createStaffSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid staff details." },
      { status: 400 }
    );
  }

  const staff = await prisma.staffMember.create({
    data: {
      businessId: user.business.id,
      name: parsed.data.name,
      roleTitle: parsed.data.roleTitle,
      bio: parsed.data.bio,
      workingHours: {
        create: [0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({
          dayOfWeek,
          isWorking: dayOfWeek >= 1 && dayOfWeek <= 5,
          startTime: "09:00",
          endTime: "17:00",
        })),
      },
      breaks: {
        create: [
          {
            dayOfWeek: null,
            label: "Lunch break",
            startTime: "12:30",
            endTime: "13:15",
          },
        ],
      },
    },
    include: {
      workingHours: { orderBy: { dayOfWeek: "asc" } },
      breaks: true,
      daysOff: { orderBy: { date: "asc" } },
    },
  });

  return NextResponse.json({ staff }, { status: 201 });
}
