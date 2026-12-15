import crypto from "node:crypto";
import { DateTime } from "luxon";
import { prisma } from "@/lib/db";
import { hashPassword } from "@/lib/auth";
import { buildMinuteBlocks } from "@/lib/bookings";
import { resolveLocalDateTime } from "@/lib/availability";

export const DEMO_OWNER_EMAIL = "owner@demo.slotwise.app";
export const DEMO_OWNER_PASSWORD = "demo-barber-login";
export const DEMO_BUSINESS_SLUG = "bramwell-barber";
export const DEMO_TIMEZONE = "America/Los_Angeles";

interface StaffSpec {
  name: string;
  roleTitle: string;
  bio: string;
  workingDays: number[];
  startTime: string;
  endTime: string;
  breakStart: string;
  breakEnd: string;
}

const STAFF_SPECS: StaffSpec[] = [
  {
    name: "Martin Bramwell",
    roleTitle: "Owner & Master Barber",
    bio: "Scissor cuts, classic tapers, and straight-razor shaves.",
    workingDays: [2, 3, 4, 5, 6],
    startTime: "09:00",
    endTime: "17:30",
    breakStart: "12:30",
    breakEnd: "13:15",
  },
  {
    name: "Hannah Kowalski",
    roleTitle: "Senior Barber",
    bio: "Precision fades, textured crops, and beard detailing.",
    workingDays: [1, 2, 3, 4, 5],
    startTime: "09:00",
    endTime: "17:00",
    breakStart: "12:00",
    breakEnd: "12:45",
  },
  {
    name: "Devon Patel",
    roleTitle: "Barber",
    bio: "Modern clipper work, long-hair layering, and hot towel shaves.",
    workingDays: [0, 3, 4, 5, 6],
    startTime: "10:00",
    endTime: "18:30",
    breakStart: "13:30",
    breakEnd: "14:15",
  },
];

export async function ensureDemoBusiness(): Promise<{
  businessId: string;
  slug: string;
  ownerEmail: string;
}> {
  const existing = await prisma.business.findUnique({
    where: { slug: DEMO_BUSINESS_SLUG },
    include: { owner: true },
  });

  if (existing) {
    return {
      businessId: existing.id,
      slug: existing.slug,
      ownerEmail: existing.owner.email,
    };
  }

  const passwordHash = await hashPassword(DEMO_OWNER_PASSWORD);

  const owner = await prisma.user.create({
    data: {
      email: DEMO_OWNER_EMAIL,
      name: "Martin Bramwell",
      passwordHash,
      role: "OWNER",
    },
  });

  const business = await prisma.business.create({
    data: {
      ownerId: owner.id,
      name: "Bramwell Barber Shop",
      slug: DEMO_BUSINESS_SLUG,
      category: "Barber Shop",
      description:
        "Fictional demo business for Slotwise. Traditional haircuts, beard work, and hot towel shaves in Southeast Portland.",
      address: "418 SE Hawthorne Blvd, Portland, OR 97214 (Fictional demo address)",
      phone: "(503) 555-0148",
      timezone: DEMO_TIMEZONE,
      currency: "USD",
      slotIntervalMinutes: 15,
      bufferMinutes: 10,
      minNoticeMinutes: 60,
      maxAdvanceDays: 30,
      cancellationWindowHours: 24,
      isDemo: true,
    },
  });

  const services = await Promise.all([
    prisma.service.create({
      data: {
        businessId: business.id,
        name: "Classic Haircut",
        description: "Consultation, scissor or clipper cut, hot lather neck shave, and rinse.",
        durationMinutes: 45,
        priceCents: 4200,
        depositCents: 1200,
        sortOrder: 1,
      },
    }),
    prisma.service.create({
      data: {
        businessId: business.id,
        name: "Haircut & Beard Trim",
        description: "Full haircut paired with beard shaping, razor line-up, and balm.",
        durationMinutes: 60,
        priceCents: 6200,
        depositCents: 1800,
        sortOrder: 2,
      },
    }),
    prisma.service.create({
      data: {
        businessId: business.id,
        name: "Beard Shaping & Hot Towel",
        description: "Clipper and scissor beard sculpt with steamed towel finish.",
        durationMinutes: 30,
        priceCents: 3000,
        depositCents: 1000,
        sortOrder: 3,
      },
    }),
    prisma.service.create({
      data: {
        businessId: business.id,
        name: "Clipper Cut",
        description: "Single-length or tapered clipper cut with neck cleanup.",
        durationMinutes: 30,
        priceCents: 3200,
        depositCents: 1000,
        sortOrder: 4,
      },
    }),
  ]);

  const nowZone = DateTime.now().setZone(DEMO_TIMEZONE).startOf("day");
  const dayOffDate = nowZone.plus({ days: 5 }).toISODate() ?? "2026-12-20";

  const createdStaff: Array<
    Awaited<ReturnType<typeof prisma.staffMember.create>> & {
      workingHours: Array<{ dayOfWeek: number; isWorking: boolean }>;
    }
  > = [];
  for (let i = 0; i < STAFF_SPECS.length; i++) {
    const spec = STAFF_SPECS[i];
    const staff = await prisma.staffMember.create({
      data: {
        businessId: business.id,
        name: spec.name,
        roleTitle: spec.roleTitle,
        bio: spec.bio,
        workingHours: {
          create: [0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({
            dayOfWeek,
            isWorking: spec.workingDays.includes(dayOfWeek),
            startTime: spec.startTime,
            endTime: spec.endTime,
          })),
        },
        breaks: {
          create: [
            {
              dayOfWeek: null,
              label: "Lunch break",
              startTime: spec.breakStart,
              endTime: spec.breakEnd,
            },
          ],
        },
        ...(i === 2
          ? {
              daysOff: {
                create: [{ date: dayOffDate, reason: "Personal day" }],
              },
            }
          : {}),
      },
      include: { workingHours: true },
    });
    createdStaff.push(staff);
  }

  const pickWorkingStaff = (date: DateTime, fallbackIndex: number) => {
    const dow = date.weekday % 7;
    return (
      createdStaff.find((s) =>
        s.workingHours.some((w) => w.dayOfWeek === dow && w.isWorking)
      ) ?? createdStaff[fallbackIndex % createdStaff.length]
    );
  };

  const todayDate = nowZone.toISODate()!;
  const yesterday = nowZone.minus({ days: 1 });
  const yesterdayDate = yesterday.toISODate()!;
  const tomorrow = nowZone.plus({ days: 1 });
  const tomorrowDate = tomorrow.toISODate()!;
  const twoDaysAgo = nowZone.minus({ days: 2 });
  const twoDaysAgoDate = twoDaysAgo.toISODate()!;

  const todayStaffA = pickWorkingStaff(nowZone, 0);
  const todayStaffB =
    createdStaff.find(
      (s) =>
        s.id !== todayStaffA.id &&
        s.workingHours.some((w) => w.dayOfWeek === nowZone.weekday % 7 && w.isWorking)
    ) ?? todayStaffA;

  const sampleBookings: Array<{
    dateStr: string;
    time: string;
    staffId: string;
    service: (typeof services)[number];
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    notes: string;
    status: string;
    depositStatus: string;
  }> = [
    {
      dateStr: yesterdayDate,
      time: "10:00",
      staffId: pickWorkingStaff(yesterday, 1).id,
      service: services[0],
      customerName: "Owen Gallagher",
      customerEmail: "owen.gallagher@demo.slotwise.app",
      customerPhone: "(503) 555-0191",
      notes: "Fictional sample booking. Low taper on the sides.",
      status: "COMPLETED",
      depositStatus: "HELD_DEMO",
    },
    {
      dateStr: yesterdayDate,
      time: "15:00",
      staffId: pickWorkingStaff(yesterday, 0).id,
      service: services[3],
      customerName: "Rachel Lindqvist",
      customerEmail: "rachel.l@demo.slotwise.app",
      customerPhone: "(503) 555-0134",
      notes: "Fictional sample booking.",
      status: "NO_SHOW",
      depositStatus: "HELD_DEMO",
    },
    {
      dateStr: todayDate,
      time: "10:00",
      staffId: todayStaffA.id,
      service: services[1],
      customerName: "Caleb Ortiz",
      customerEmail: "caleb.ortiz@demo.slotwise.app",
      customerPhone: "(503) 555-0162",
      notes: "Fictional sample booking. Keep beard length around half inch.",
      status: "CONFIRMED",
      depositStatus: "HELD_DEMO",
    },
    {
      dateStr: todayDate,
      time: "14:30",
      staffId: todayStaffB.id,
      service: services[0],
      customerName: "Nora Takahashi",
      customerEmail: "nora.t@demo.slotwise.app",
      customerPhone: "(503) 555-0177",
      notes: "Fictional sample booking.",
      status: "CONFIRMED",
      depositStatus: "HELD_DEMO",
    },
    {
      dateStr: tomorrowDate,
      time: "11:00",
      staffId: pickWorkingStaff(tomorrow, 2).id,
      service: services[2],
      customerName: "Samir Haddad",
      customerEmail: "samir.h@demo.slotwise.app",
      customerPhone: "(503) 555-0183",
      notes: "Fictional sample booking. Sensitive skin, unscented oil preferred.",
      status: "CONFIRMED",
      depositStatus: "HELD_DEMO",
    },
    {
      dateStr: twoDaysAgoDate,
      time: "11:30",
      staffId: pickWorkingStaff(twoDaysAgo, 1).id,
      service: services[0],
      customerName: "Tessa Morales",
      customerEmail: "tessa.m@demo.slotwise.app",
      customerPhone: "(503) 555-0129",
      notes: "Fictional sample booking.",
      status: "CANCELLED",
      depositStatus: "REFUNDED_DEMO",
    },
  ];

  for (const item of sampleBookings) {
    const startDt = resolveLocalDateTime(item.dateStr, item.time, DEMO_TIMEZONE);
    if (!startDt) continue;
    const startAt = startDt.toJSDate();
    const endAt = new Date(startAt.getTime() + item.service.durationMinutes * 60_000);
    const manageToken = crypto.randomBytes(18).toString("base64url");

    const booking = await prisma.booking.create({
      data: {
        businessId: business.id,
        serviceId: item.service.id,
        staffId: item.staffId,
        customerName: item.customerName,
        customerEmail: item.customerEmail,
        customerPhone: item.customerPhone,
        notes: item.notes,
        startAt,
        endAt,
        bufferMinutes: business.bufferMinutes,
        status: item.status,
        priceCents: item.service.priceCents,
        depositCents: item.service.depositCents,
        depositStatus: item.depositStatus,
        paymentProvider: "DEMO",
        paymentReference: `demo_seed_${crypto.randomBytes(4).toString("hex")}`,
        manageToken,
        cancelledAt: item.status === "CANCELLED" ? twoDaysAgo.toJSDate() : null,
        cancellationReason: item.status === "CANCELLED" ? "Cancelled ahead of cutoff" : null,
      },
    });

    if (item.status !== "CANCELLED") {
      const blocks = buildMinuteBlocks(startAt, endAt, business.bufferMinutes);
      await prisma.staffTimeBlock.createMany({
        data: blocks.map((blockStartMinute) => ({
          staffId: item.staffId,
          bookingId: booking.id,
          blockStartMinute,
        })),
      });
    }

    const now = new Date();
    const reminder24h = new Date(startAt.getTime() - 24 * 60 * 60_000);
    const reminder2h = new Date(startAt.getTime() - 2 * 60 * 60_000);

    await prisma.reminder.createMany({
      data: [
        {
          bookingId: booking.id,
          type: "CONFIRMATION",
          channel: "EMAIL",
          recipientEmail: item.customerEmail,
          scheduledFor: new Date(startAt.getTime() - 48 * 60 * 60_000),
          status: "SENT",
          sentAt: new Date(startAt.getTime() - 48 * 60 * 60_000),
          deliveryNote: `[DEMO EMAIL STUB] Simulated confirmation email to ${item.customerEmail}`,
        },
        {
          bookingId: booking.id,
          type: "REMINDER_24H",
          channel: "EMAIL",
          recipientEmail: item.customerEmail,
          scheduledFor: reminder24h,
          status:
            item.status === "CANCELLED"
              ? "CANCELLED"
              : reminder24h <= now
                ? "SENT"
                : "PENDING",
          sentAt: item.status !== "CANCELLED" && reminder24h <= now ? reminder24h : null,
          deliveryNote:
            item.status !== "CANCELLED" && reminder24h <= now
              ? `[DEMO EMAIL STUB] Simulated 24h reminder to ${item.customerEmail}`
              : "",
        },
        {
          bookingId: booking.id,
          type: "REMINDER_2H",
          channel: "EMAIL",
          recipientEmail: item.customerEmail,
          scheduledFor: reminder2h,
          status:
            item.status === "CANCELLED"
              ? "CANCELLED"
              : reminder2h <= now
                ? "SENT"
                : "PENDING",
          sentAt: item.status !== "CANCELLED" && reminder2h <= now ? reminder2h : null,
          deliveryNote:
            item.status !== "CANCELLED" && reminder2h <= now
              ? `[DEMO EMAIL STUB] Simulated 2h reminder to ${item.customerEmail}`
              : "",
        },
      ],
    });
  }

  return {
    businessId: business.id,
    slug: business.slug,
    ownerEmail: owner.email,
  };
}

export async function resetAndSeedDemoBusiness() {
  await prisma.user.deleteMany({
    where: { email: DEMO_OWNER_EMAIL },
  });
  return ensureDemoBusiness();
}
