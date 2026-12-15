import { NextResponse } from "next/server";
import { DateTime } from "luxon";
import { prisma } from "@/lib/db";
import { computeAvailableSlotsForDay } from "@/lib/availability";
import { getPaymentModeInfo } from "@/lib/payments";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const { searchParams } = new URL(request.url);
  const serviceId = searchParams.get("serviceId");
  const staffId = searchParams.get("staffId") ?? "any";
  const dateStr = searchParams.get("date");
  const excludeBookingId = searchParams.get("excludeBookingId") ?? undefined;

  if (!serviceId || !dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return NextResponse.json(
      { error: "Please provide a valid serviceId and YYYY-MM-DD date." },
      { status: 400 }
    );
  }

  const business = await prisma.business.findUnique({ where: { slug } });
  if (!business) {
    return NextResponse.json({ error: "Business not found." }, { status: 404 });
  }

  const service = await prisma.service.findFirst({
    where: { id: serviceId, businessId: business.id, isActive: true },
  });
  if (!service) {
    return NextResponse.json({ error: "Service not found." }, { status: 404 });
  }

  const dayStart = DateTime.fromISO(dateStr, { zone: business.timezone }).startOf("day");
  if (!dayStart.isValid) {
    return NextResponse.json({ error: "Invalid date." }, { status: 400 });
  }

  const windowStart = dayStart.minus({ hours: 12 }).toJSDate();
  const windowEnd = dayStart.plus({ days: 1, hours: 12 }).toJSDate();

  const staffList = await prisma.staffMember.findMany({
    where: { businessId: business.id, isActive: true },
    orderBy: { createdAt: "asc" },
    include: {
      workingHours: true,
      breaks: true,
      daysOff: true,
      bookings: {
        where: {
          status: { not: "CANCELLED" },
          startAt: { lt: windowEnd },
          endAt: { gt: windowStart },
        },
        select: {
          id: true,
          startAt: true,
          endAt: true,
          bufferMinutes: true,
          status: true,
        },
      },
    },
  });

  const slots = computeAvailableSlotsForDay({
    dateStr,
    business,
    durationMinutes: service.durationMinutes,
    staffList,
    staffId,
    excludeBookingId,
  });

  return NextResponse.json({
    slots,
    timezone: business.timezone,
    paymentMode: getPaymentModeInfo(),
  });
}
