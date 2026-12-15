import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { formatDateTimeInZone } from "@/lib/format";

export async function scheduleBookingReminders(
  tx: Prisma.TransactionClient,
  params: {
    bookingId: string;
    recipientEmail: string;
    startAt: Date;
    now?: Date;
  }
) {
  const now = params.now ?? new Date();
  const records: Array<{
    bookingId: string;
    type: string;
    channel: string;
    recipientEmail: string;
    scheduledFor: Date;
    status: string;
  }> = [
    {
      bookingId: params.bookingId,
      type: "CONFIRMATION",
      channel: "EMAIL",
      recipientEmail: params.recipientEmail,
      scheduledFor: now,
      status: "PENDING",
    },
  ];

  const twentyFourHoursBefore = new Date(params.startAt.getTime() - 24 * 60 * 60_000);
  if (twentyFourHoursBefore > now) {
    records.push({
      bookingId: params.bookingId,
      type: "REMINDER_24H",
      channel: "EMAIL",
      recipientEmail: params.recipientEmail,
      scheduledFor: twentyFourHoursBefore,
      status: "PENDING",
    });
  }

  const twoHoursBefore = new Date(params.startAt.getTime() - 2 * 60 * 60_000);
  if (twoHoursBefore > now) {
    records.push({
      bookingId: params.bookingId,
      type: "REMINDER_2H",
      channel: "EMAIL",
      recipientEmail: params.recipientEmail,
      scheduledFor: twoHoursBefore,
      status: "PENDING",
    });
  }

  await tx.reminder.createMany({ data: records });
}

export async function cancelPendingReminders(
  tx: Prisma.TransactionClient,
  bookingId: string
) {
  await tx.reminder.updateMany({
    where: {
      bookingId,
      status: "PENDING",
    },
    data: {
      status: "CANCELLED",
      deliveryNote: "Cancelled after booking update.",
    },
  });
}

function sendStubbedEmail(params: {
  to: string;
  subject: string;
  body: string;
}): { deliveryNote: string } {
  const note = `[DEMO EMAIL STUB] Simulated email to ${params.to}: ${params.subject}`;
  if (process.env.NODE_ENV !== "test") {
    console.info(note);
  }
  return { deliveryNote: note };
}

export async function processDueReminders(options?: {
  now?: Date;
  bookingId?: string;
}): Promise<{ processed: number; sentIds: string[] }> {
  const now = options?.now ?? new Date();

  const dueReminders = await prisma.reminder.findMany({
    where: {
      status: "PENDING",
      scheduledFor: { lte: now },
      ...(options?.bookingId ? { bookingId: options.bookingId } : {}),
      booking: {
        status: "CONFIRMED",
      },
    },
    include: {
      booking: {
        include: {
          business: true,
          service: true,
          staff: true,
        },
      },
    },
    orderBy: { scheduledFor: "asc" },
  });

  const sentIds: string[] = [];

  for (const reminder of dueReminders) {
    const when = formatDateTimeInZone(
      reminder.booking.startAt,
      reminder.booking.business.timezone
    );

    const subject =
      reminder.type === "CONFIRMATION"
        ? `Booking confirmed at ${reminder.booking.business.name}`
        : `Reminder: ${reminder.booking.service.name} on ${when}`;

    const body = `Hi ${reminder.booking.customerName}, your ${reminder.booking.service.name} with ${reminder.booking.staff.name} is scheduled for ${when}.`;

    const { deliveryNote } = sendStubbedEmail({
      to: reminder.recipientEmail,
      subject,
      body,
    });

    await prisma.reminder.update({
      where: { id: reminder.id },
      data: {
        status: "SENT",
        sentAt: now,
        deliveryNote,
      },
    });

    sentIds.push(reminder.id);
  }

  return {
    processed: sentIds.length,
    sentIds,
  };
}
