import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { DateTime } from "luxon";
import { prisma } from "@/lib/db";
import { hashPassword } from "@/lib/auth";
import {
  BookingError,
  cancelBookingByManageToken,
  createBookingAtomic,
  rescheduleBookingByManageToken,
} from "@/lib/bookings";
import { processDueReminders } from "@/lib/reminders/service";

const TEST_EMAIL = "concurrency-owner@slotwise-test.example";
const TEST_SLUG = "slotwise-concurrency-test-shop";

let staffAId = "";
let staffBId = "";
let serviceId = "";

beforeAll(async () => {
  await prisma.user.deleteMany({ where: { email: TEST_EMAIL } });

  const owner = await prisma.user.create({
    data: {
      email: TEST_EMAIL,
      name: "Claire Benton",
      passwordHash: await hashPassword("test-password-123"),
      role: "OWNER",
    },
  });

  const business = await prisma.business.create({
    data: {
      ownerId: owner.id,
      name: "Benton Test Barber",
      slug: TEST_SLUG,
      timezone: "America/Los_Angeles",
      slotIntervalMinutes: 15,
      bufferMinutes: 10,
      minNoticeMinutes: 30,
      maxAdvanceDays: 30,
      cancellationWindowHours: 24,
    },
  });

  const service = await prisma.service.create({
    data: {
      businessId: business.id,
      name: "Haircut",
      durationMinutes: 30,
      priceCents: 4000,
      depositCents: 1200,
    },
  });
  serviceId = service.id;

  const hours = [0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({
    dayOfWeek,
    isWorking: true,
    startTime: "09:00",
    endTime: "17:00",
  }));

  const staffA = await prisma.staffMember.create({
    data: {
      businessId: business.id,
      name: "Claire Benton",
      roleTitle: "Barber",
      workingHours: { create: hours },
    },
  });
  staffAId = staffA.id;

  const staffB = await prisma.staffMember.create({
    data: {
      businessId: business.id,
      name: "Gavin Brooks",
      roleTitle: "Barber",
      workingHours: { create: hours },
    },
  });
  staffBId = staffB.id;
});

afterAll(async () => {
  await prisma.user.deleteMany({ where: { email: TEST_EMAIL } });
  await prisma.$disconnect();
});

describe("concurrent booking protection, policy, and reminders", () => {
  it("prevents double booking when two customers submit the exact same slot at once", async () => {
    const now = DateTime.now().setZone("America/Los_Angeles").startOf("day").toJSDate();
    const targetStart = DateTime.now()
      .setZone("America/Los_Angeles")
      .startOf("day")
      .plus({ days: 2, hours: 10 })
      .toJSDate();

    const payload = {
      businessSlug: TEST_SLUG,
      serviceId,
      staffId: staffAId,
      startAtIso: targetStart.toISOString(),
      now,
    };

    const results = await Promise.allSettled([
      createBookingAtomic({
        ...payload,
        customerName: "Customer One",
        customerEmail: "one@example.test",
      }),
      createBookingAtomic({
        ...payload,
        customerName: "Customer Two",
        customerEmail: "two@example.test",
      }),
    ]);

    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter(
      (r): r is PromiseRejectedResult => r.status === "rejected"
    );

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect(rejected[0].reason).toBeInstanceOf(BookingError);
    expect((rejected[0].reason as BookingError).statusCode).toBe(409);
  });

  it("assigns different staff for parallel 'any' requests and rejects when full", async () => {
    const now = DateTime.now().setZone("America/Los_Angeles").startOf("day").toJSDate();
    const targetStart = DateTime.now()
      .setZone("America/Los_Angeles")
      .startOf("day")
      .plus({ days: 3, hours: 11 })
      .toJSDate();

    const firstTwo = await Promise.all([
      createBookingAtomic({
        businessSlug: TEST_SLUG,
        serviceId,
        staffId: "any",
        startAtIso: targetStart.toISOString(),
        customerName: "Any First",
        customerEmail: "any1@example.test",
        now,
      }),
      createBookingAtomic({
        businessSlug: TEST_SLUG,
        serviceId,
        staffId: "any",
        startAtIso: targetStart.toISOString(),
        customerName: "Any Second",
        customerEmail: "any2@example.test",
        now,
      }),
    ]);

    const assignedStaffIds = new Set(firstTwo.map((b) => b.staffId));
    expect(assignedStaffIds).toEqual(new Set([staffAId, staffBId]));

    await expect(
      createBookingAtomic({
        businessSlug: TEST_SLUG,
        serviceId,
        staffId: "any",
        startAtIso: targetStart.toISOString(),
        customerName: "Any Third",
        customerEmail: "any3@example.test",
        now,
      })
    ).rejects.toMatchObject({ statusCode: 409 });
  });

  it("applies deposit refund rules on cancel, releases the slot, and supports reschedule", async () => {
    const now = DateTime.now().setZone("America/Los_Angeles").startOf("day").toJSDate();
    const slotStart = DateTime.now()
      .setZone("America/Los_Angeles")
      .startOf("day")
      .plus({ days: 4, hours: 14 })
      .toJSDate();
    const rescheduledStart = DateTime.now()
      .setZone("America/Los_Angeles")
      .startOf("day")
      .plus({ days: 4, hours: 15 })
      .toJSDate();

    const booking = await createBookingAtomic({
      businessSlug: TEST_SLUG,
      serviceId,
      staffId: staffAId,
      startAtIso: slotStart.toISOString(),
      customerName: "Maya Alvarez",
      customerEmail: "maya.a@example.test",
      now,
    });

    // Confirmation reminder should already be SENT, while 24h and 2h stay PENDING
    const initialReminders = await prisma.reminder.findMany({
      where: { bookingId: booking.id },
    });
    expect(initialReminders.find((r) => r.type === "CONFIRMATION")?.status).toBe("SENT");
    expect(initialReminders.find((r) => r.type === "REMINDER_24H")?.status).toBe("PENDING");

    // Reschedule ahead of the 24h cutoff
    const rescheduled = await rescheduleBookingByManageToken({
      manageToken: booking.manageToken,
      newStartAtIso: rescheduledStart.toISOString(),
      now,
    });
    expect(rescheduled.startAt.getTime()).toBe(rescheduledStart.getTime());

    // Process 24h reminder when time reaches 23h before rescheduled slot
    const reminderTime = new Date(rescheduledStart.getTime() - 23 * 60 * 60_000);
    const workerResult = await processDueReminders({
      now: reminderTime,
      bookingId: booking.id,
    });
    expect(workerResult.processed).toBe(1);

    // Cancel outside cutoff -> refunded in demo mode and slot reopened
    const cancelled = await cancelBookingByManageToken({
      manageToken: booking.manageToken,
      reason: "Schedule changed",
      now,
    });
    expect(cancelled.eligibleForRefund).toBe(true);
    expect(cancelled.booking.depositStatus).toBe("REFUNDED_DEMO");

    // Slot is now free for another customer
    const rebooked = await createBookingAtomic({
      businessSlug: TEST_SLUG,
      serviceId,
      staffId: staffAId,
      startAtIso: rescheduledStart.toISOString(),
      customerName: "Liam Foster",
      customerEmail: "liam.f@example.test",
      now,
    });
    expect(rebooked.status).toBe("CONFIRMED");

    // Late cancellation inside 24h window forfeits demo deposit
    const lateNow = new Date(rescheduledStart.getTime() - 4 * 60 * 60_000);
    const lateCancel = await cancelBookingByManageToken({
      manageToken: rebooked.manageToken,
      now: lateNow,
    });
    expect(lateCancel.eligibleForRefund).toBe(false);
    expect(lateCancel.booking.depositStatus).toBe("FORFEITED_DEMO");
  });
});
