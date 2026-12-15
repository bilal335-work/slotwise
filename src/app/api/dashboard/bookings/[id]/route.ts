import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { refundDeposit } from "@/lib/payments";
import { cancelPendingReminders } from "@/lib/reminders/service";

const updateBookingSchema = z.object({
  status: z.enum(["CONFIRMED", "COMPLETED", "NO_SHOW", "CANCELLED"]),
  cancellationReason: z.string().trim().max(300).optional(),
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
  const body = await request.json();
  const parsed = updateBookingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid status update." },
      { status: 400 }
    );
  }

  const existing = await prisma.booking.findFirst({
    where: { id, businessId: user.business.id },
  });
  if (!existing) {
    return NextResponse.json({ error: "Booking not found." }, { status: 404 });
  }

  const nextStatus = parsed.data.status;
  let nextDepositStatus = existing.depositStatus;

  if (nextStatus === "CANCELLED" && existing.status !== "CANCELLED") {
    const refund = await refundDeposit({
      paymentProvider: existing.paymentProvider,
      paymentReference: existing.paymentReference,
      depositCents: existing.depositCents,
    });
    nextDepositStatus = refund.depositStatus;
  }

  const updated = await prisma.$transaction(async (tx) => {
    const booking = await tx.booking.update({
      where: { id: existing.id },
      data: {
        status: nextStatus,
        depositStatus: nextDepositStatus,
        ...(nextStatus === "CANCELLED"
          ? {
              cancelledAt: new Date(),
              cancellationReason:
                parsed.data.cancellationReason || "Cancelled by shop owner",
            }
          : {}),
      },
    });

    if (nextStatus === "CANCELLED") {
      await tx.staffTimeBlock.deleteMany({ where: { bookingId: existing.id } });
      await cancelPendingReminders(tx, existing.id);
    }

    return booking;
  });

  return NextResponse.json({ booking: updated });
}
