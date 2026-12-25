import { DateTime } from "luxon";
import { prisma } from "@/lib/db";
import { getPaymentModeInfo } from "@/lib/payments";
import { todayDateInZone } from "@/lib/format";

export interface ConsoleServiceSnapshot {
  id: string;
  name: string;
  description: string;
  durationMinutes: number;
  priceCents: number;
  depositCents: number;
  isActive: boolean;
}

export interface ConsoleStaffSnapshot {
  id: string;
  name: string;
  roleTitle: string;
  bio: string;
  isActive: boolean;
  workingHours: Array<{
    dayOfWeek: number;
    isWorking: boolean;
    startTime: string;
    endTime: string;
  }>;
  breaks: Array<{
    dayOfWeek: number | null;
    label: string;
    startTime: string;
    endTime: string;
  }>;
  daysOff: Array<{
    date: string;
    reason: string;
  }>;
}

export interface ConsoleBookingSnapshot {
  id: string;
  status: string;
  startAtIso: string;
  endAtIso: string;
  customerName: string;
  customerEmail: string;
  priceCents: number;
  depositCents: number;
  depositStatus: string;
  serviceId: string;
  staffId: string;
  serviceName: string;
  serviceDurationMinutes: number;
  staffName: string;
}

export interface ConsoleSnapshot {
  ownerName: string;
  business: {
    id: string;
    name: string;
    slug: string;
    category: string;
    description: string;
    address: string;
    phone: string;
    timezone: string;
    currency: string;
    slotIntervalMinutes: number;
    bufferMinutes: number;
    minNoticeMinutes: number;
    maxAdvanceDays: number;
    cancellationWindowHours: number;
    isDemo: boolean;
  };
  paymentModeLabel: string;
  todayIso: string;
  todayBadge: string;
  pendingReminders: number;
  sentReminders: number;
  services: ConsoleServiceSnapshot[];
  staff: ConsoleStaffSnapshot[];
  bookings: ConsoleBookingSnapshot[];
}

export async function getConsoleSnapshot(
  businessId: string,
  ownerName: string
): Promise<ConsoleSnapshot | null> {
  const business = await prisma.business.findUnique({
    where: { id: businessId },
  });
  if (!business) return null;

  const [services, staff, bookings, pendingReminders, sentReminders] =
    await Promise.all([
      prisma.service.findMany({
        where: { businessId: business.id },
        orderBy: { sortOrder: "asc" },
      }),
      prisma.staffMember.findMany({
        where: { businessId: business.id },
        orderBy: { createdAt: "asc" },
        include: {
          workingHours: { orderBy: { dayOfWeek: "asc" } },
          breaks: true,
          daysOff: { orderBy: { date: "asc" } },
        },
      }),
      prisma.booking.findMany({
        where: { businessId: business.id },
        include: {
          service: { select: { name: true, durationMinutes: true } },
          staff: { select: { name: true } },
        },
        orderBy: { startAt: "desc" },
      }),
      prisma.reminder.count({
        where: { booking: { businessId: business.id }, status: "PENDING" },
      }),
      prisma.reminder.count({
        where: { booking: { businessId: business.id }, status: "SENT" },
      }),
    ]);

  const paymentMode = getPaymentModeInfo();
  const todayIso = todayDateInZone(business.timezone);
  const todayBadge = DateTime.now()
    .setZone(business.timezone)
    .toFormat("ccc, MMM dd, yyyy")
    .toUpperCase();

  return {
    ownerName,
    business: {
      id: business.id,
      name: business.name,
      slug: business.slug,
      category: business.category,
      description: business.description,
      address: business.address,
      phone: business.phone,
      timezone: business.timezone,
      currency: business.currency,
      slotIntervalMinutes: business.slotIntervalMinutes,
      bufferMinutes: business.bufferMinutes,
      minNoticeMinutes: business.minNoticeMinutes,
      maxAdvanceDays: business.maxAdvanceDays,
      cancellationWindowHours: business.cancellationWindowHours,
      isDemo: business.isDemo,
    },
    paymentModeLabel: paymentMode.label,
    todayIso,
    todayBadge,
    pendingReminders,
    sentReminders,
    services: services.map((s) => ({
      id: s.id,
      name: s.name,
      description: s.description,
      durationMinutes: s.durationMinutes,
      priceCents: s.priceCents,
      depositCents: s.depositCents,
      isActive: s.isActive,
    })),
    staff: staff.map((m) => ({
      id: m.id,
      name: m.name,
      roleTitle: m.roleTitle,
      bio: m.bio,
      isActive: m.isActive,
      workingHours: m.workingHours.map((wh) => ({
        dayOfWeek: wh.dayOfWeek,
        isWorking: wh.isWorking,
        startTime: wh.startTime,
        endTime: wh.endTime,
      })),
      breaks: m.breaks.map((b) => ({
        dayOfWeek: b.dayOfWeek,
        label: b.label,
        startTime: b.startTime,
        endTime: b.endTime,
      })),
      daysOff: m.daysOff.map((d) => ({
        date: d.date,
        reason: d.reason,
      })),
    })),
    bookings: bookings.map((b) => ({
      id: b.id,
      status: b.status,
      startAtIso: b.startAt.toISOString(),
      endAtIso: b.endAt.toISOString(),
      customerName: b.customerName,
      customerEmail: b.customerEmail,
      priceCents: b.priceCents,
      depositCents: b.depositCents,
      depositStatus: b.depositStatus,
      serviceId: b.serviceId,
      staffId: b.staffId,
      serviceName: b.service.name,
      serviceDurationMinutes: b.service.durationMinutes,
      staffName: b.staff.name,
    })),
  };
}
