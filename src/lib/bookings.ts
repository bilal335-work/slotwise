import crypto from "node:crypto";
import { Prisma } from "@prisma/client";
import { DateTime } from "luxon";
import { prisma } from "@/lib/db";
import { computeStaffSlotsForDay, type AvailabilityStaffInput } from "@/lib/availability";
import { chargeDeposit, refundDeposit } from "@/lib/payments";
import {
  cancelPendingReminders,
  processDueReminders,
  scheduleBookingReminders,
} from "@/lib/reminders/service";

export class BookingError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

export function buildMinuteBlocks(
  startAt: Date,
  endAt: Date,
  bufferMinutes: number
): number[] {
  const startMinute = Math.floor(startAt.getTime() / 60_000);
  const endMinuteExclusive = Math.ceil((endAt.getTime() + bufferMinutes * 60_000) / 60_000);
  const blocks: number[] = [];
  for (let m = startMinute; m < endMinuteExclusive; m++) {
    blocks.push(m);
  }
  return blocks;
}

function isUniqueConstraintError(err: unknown): boolean {
  return (
    err instanceof Prisma.PrismaClientKnownRequestError &&
    err.code === "P2002"
  );
}

async function loadStaffAvailabilityForTx(
  tx: Prisma.TransactionClient,
  params: {
    businessId: string;
    staffId?: string;
    windowStart: Date;
    windowEnd: Date;
  }
): Promise<AvailabilityStaffInput[]> {
  const staffRows = await tx.staffMember.findMany({
    where: {
      businessId: params.businessId,
      isActive: true,
      ...(params.staffId && params.staffId !== "any" ? { id: params.staffId } : {}),
    },
    orderBy: { createdAt: "asc" },
    include: {
      workingHours: true,
      breaks: true,
      daysOff: true,
      bookings: {
        where: {
          status: { not: "CANCELLED" },
          startAt: { lt: params.windowEnd },
          endAt: { gt: params.windowStart },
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

  return staffRows;
}

export async function createBookingAtomic(input: {
  businessSlug: string;
  serviceId: string;
  staffId: string; // specific staff id or "any"
  startAtIso: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  notes?: string;
  stripePaymentIntentId?: string;
  now?: Date;
}) {
  const now = input.now ?? new Date();
  const startAt = new Date(input.startAtIso);
  if (Number.isNaN(startAt.getTime())) {
    throw new BookingError("Please choose a valid date and time.", 400);
  }

  const business = await prisma.business.findUnique({
    where: { slug: input.businessSlug },
  });
  if (!business) {
    throw new BookingError("Business not found.", 404);
  }

  const service = await prisma.service.findFirst({
    where: { id: input.serviceId, businessId: business.id, isActive: true },
  });
  if (!service) {
    throw new BookingError("Selected service isn't available.", 404);
  }

  const endAt = new Date(startAt.getTime() + service.durationMinutes * 60_000);
  const localDate = DateTime.fromJSDate(startAt, { zone: business.timezone }).toISODate();
  if (!localDate) {
    throw new BookingError("Could not resolve appointment date in business timezone.", 400);
  }

  // Verify deposit before entering the short SQLite write transaction
  const payment = await chargeDeposit({
    depositCents: service.depositCents,
    currency: business.currency,
    customerEmail: input.customerEmail,
    stripePaymentIntentId: input.stripePaymentIntentId,
  });

  const windowStart = new Date(startAt.getTime() - 24 * 60 * 60_000);
  const windowEnd = new Date(endAt.getTime() + 24 * 60 * 60_000);
  const maxAttempts = input.staffId === "any" ? 3 : 1;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const created = await prisma.$transaction(async (tx) => {
        const staffCandidates = await loadStaffAvailabilityForTx(tx, {
          businessId: business.id,
          staffId: input.staffId,
          windowStart,
          windowEnd,
        });

        if (staffCandidates.length === 0) {
          throw new BookingError("Selected staff member isn't available.", 404);
        }

        const matchingStaff = staffCandidates.filter((staff) => {
          const slots = computeStaffSlotsForDay({
            dateStr: localDate,
            business,
            durationMinutes: service.durationMinutes,
            staff,
            now,
          });
          return slots.some((slot) => slot.startAt.getTime() === startAt.getTime());
        });

        if (matchingStaff.length === 0) {
          throw new BookingError(
            "That time slot isn't available anymore. Please choose another time.",
            409
          );
        }

        const chosenStaff = matchingStaff[0];
        const minuteBlocks = buildMinuteBlocks(startAt, endAt, business.bufferMinutes);
        const manageToken = crypto.randomBytes(24).toString("base64url");

        const booking = await tx.booking.create({
          data: {
            businessId: business.id,
            serviceId: service.id,
            staffId: chosenStaff.id,
            customerName: input.customerName.trim(),
            customerEmail: input.customerEmail.trim().toLowerCase(),
            customerPhone: (input.customerPhone ?? "").trim(),
            notes: (input.notes ?? "").trim(),
            startAt,
            endAt,
            bufferMinutes: business.bufferMinutes,
            status: "CONFIRMED",
            priceCents: service.priceCents,
            depositCents: service.depositCents,
            depositStatus: payment.depositStatus,
            paymentProvider: payment.provider,
            paymentReference: payment.paymentReference,
            manageToken,
          },
          include: {
            business: true,
            service: true,
            staff: true,
          },
        });

        try {
          await tx.staffTimeBlock.createMany({
            data: minuteBlocks.map((blockStartMinute) => ({
              staffId: chosenStaff.id,
              bookingId: booking.id,
              blockStartMinute,
            })),
          });
        } catch (err) {
          if (isUniqueConstraintError(err)) {
            throw new BookingError(
              "That time slot was just booked by someone else. Please pick another time.",
              409
            );
          }
          throw err;
        }

        await scheduleBookingReminders(tx, {
          bookingId: booking.id,
          recipientEmail: booking.customerEmail,
          startAt: booking.startAt,
          now,
        });

        return booking;
      });

      await processDueReminders({ now, bookingId: created.id });
      return created;
    } catch (err) {
      // Retry when "any" staff collided on a specific barber so another free barber can be chosen
      const canRetry =
        input.staffId === "any" &&
        attempt < maxAttempts &&
        err instanceof BookingError &&
        err.statusCode === 409;
      if (canRetry) {
        continue;
      }
      if (payment.provider === "STRIPE" && service.depositCents > 0) {
        await refundDeposit({
          paymentProvider: payment.provider,
          paymentReference: payment.paymentReference,
          depositCents: service.depositCents,
        }).catch(() => undefined);
      }
      throw err;
    }
  }

  throw new BookingError("That time slot isn't available anymore.", 409);
}

export async function cancelBookingByManageToken(params: {
  manageToken: string;
  reason?: string;
  now?: Date;
}) {
  const now = params.now ?? new Date();
  const existing = await prisma.booking.findUnique({
    where: { manageToken: params.manageToken },
    include: { business: true, service: true, staff: true },
  });

  if (!existing) {
    throw new BookingError("Booking link wasn't found.", 404);
  }
  if (existing.status === "CANCELLED") {
    throw new BookingError("This appointment is already cancelled.", 400);
  }
  if (existing.status !== "CONFIRMED") {
    throw new BookingError("Only upcoming confirmed appointments can be cancelled.", 400);
  }
  if (existing.startAt.getTime() <= now.getTime()) {
    throw new BookingError("Past appointments can't be cancelled online.", 400);
  }

  const hoursUntilStart = (existing.startAt.getTime() - now.getTime()) / 3_600_000;
  const eligibleForRefund = hoursUntilStart >= existing.business.cancellationWindowHours;

  let nextDepositStatus = existing.depositStatus;
  let refundNote = "No deposit was held.";

  if (existing.depositCents > 0) {
    if (eligibleForRefund) {
      const refund = await refundDeposit({
        paymentProvider: existing.paymentProvider,
        paymentReference: existing.paymentReference,
        depositCents: existing.depositCents,
      });
      nextDepositStatus = refund.depositStatus;
      refundNote = refund.note;
    } else {
      nextDepositStatus =
        existing.paymentProvider === "STRIPE" ? "FORFEITED_STRIPE" : "FORFEITED_DEMO";
      refundNote = `Cancelled inside the ${existing.business.cancellationWindowHours}-hour cutoff, so the deposit was forfeited per shop policy.`;
    }
  }

  const updated = await prisma.$transaction(async (tx) => {
    const booking = await tx.booking.update({
      where: { id: existing.id },
      data: {
        status: "CANCELLED",
        cancelledAt: now,
        cancellationReason: (params.reason ?? "").trim() || "Cancelled by customer",
        depositStatus: nextDepositStatus,
      },
      include: { business: true, service: true, staff: true },
    });

    await tx.staffTimeBlock.deleteMany({
      where: { bookingId: existing.id },
    });

    await cancelPendingReminders(tx, existing.id);

    return booking;
  });

  return {
    booking: updated,
    eligibleForRefund,
    refundNote,
  };
}

export async function rescheduleBookingByManageToken(params: {
  manageToken: string;
  newStartAtIso: string;
  staffId?: string;
  now?: Date;
}) {
  const now = params.now ?? new Date();
  const newStartAt = new Date(params.newStartAtIso);
  if (Number.isNaN(newStartAt.getTime())) {
    throw new BookingError("Please choose a valid new date and time.", 400);
  }

  const existing = await prisma.booking.findUnique({
    where: { manageToken: params.manageToken },
    include: { business: true, service: true, staff: true },
  });

  if (!existing) {
    throw new BookingError("Booking link wasn't found.", 404);
  }
  if (existing.status !== "CONFIRMED") {
    throw new BookingError("Only confirmed appointments can be rescheduled.", 400);
  }

  const hoursUntilStart = (existing.startAt.getTime() - now.getTime()) / 3_600_000;
  if (hoursUntilStart < existing.business.cancellationWindowHours) {
    throw new BookingError(
      `Online rescheduling closes ${existing.business.cancellationWindowHours} hours before your appointment.`,
      400
    );
  }

  const newEndAt = new Date(newStartAt.getTime() + existing.service.durationMinutes * 60_000);
  const localDate = DateTime.fromJSDate(newStartAt, {
    zone: existing.business.timezone,
  }).toISODate();
  if (!localDate) {
    throw new BookingError("Invalid appointment date.", 400);
  }

  const windowStart = new Date(newStartAt.getTime() - 24 * 60 * 60_000);
  const windowEnd = new Date(newEndAt.getTime() + 24 * 60 * 60_000);
  const requestedStaffId = params.staffId || existing.staffId;

  const updated = await prisma.$transaction(async (tx) => {
    await tx.staffTimeBlock.deleteMany({
      where: { bookingId: existing.id },
    });

    const staffCandidates = await loadStaffAvailabilityForTx(tx, {
      businessId: existing.businessId,
      staffId: requestedStaffId,
      windowStart,
      windowEnd,
    });

    const matchingStaff = staffCandidates.filter((staff) => {
      const slots = computeStaffSlotsForDay({
        dateStr: localDate,
        business: existing.business,
        durationMinutes: existing.service.durationMinutes,
        staff,
        now,
        excludeBookingId: existing.id,
      });
      return slots.some((slot) => slot.startAt.getTime() === newStartAt.getTime());
    });

    const chosenStaff = matchingStaff[0];
    if (!chosenStaff) {
      throw new BookingError(
        "That new time slot isn't available. Your original time hasn't changed.",
        409
      );
    }

    const minuteBlocks = buildMinuteBlocks(
      newStartAt,
      newEndAt,
      existing.business.bufferMinutes
    );

    try {
      await tx.staffTimeBlock.createMany({
        data: minuteBlocks.map((blockStartMinute) => ({
          staffId: chosenStaff.id,
          bookingId: existing.id,
          blockStartMinute,
        })),
      });
    } catch (err) {
      if (isUniqueConstraintError(err)) {
        throw new BookingError(
          "That new time slot was just taken. Your original time hasn't changed.",
          409
        );
      }
      throw err;
    }

    const booking = await tx.booking.update({
      where: { id: existing.id },
      data: {
        staffId: chosenStaff.id,
        startAt: newStartAt,
        endAt: newEndAt,
        bufferMinutes: existing.business.bufferMinutes,
      },
      include: {
        business: true,
        service: true,
        staff: true,
      },
    });

    await cancelPendingReminders(tx, existing.id);
    await scheduleBookingReminders(tx, {
      bookingId: booking.id,
      recipientEmail: booking.customerEmail,
      startAt: booking.startAt,
      now,
    });

    return booking;
  });

  await processDueReminders({ now, bookingId: updated.id });

  return updated;
}
