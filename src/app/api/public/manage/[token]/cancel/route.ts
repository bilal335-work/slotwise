import { NextResponse } from "next/server";
import { z } from "zod";
import { BookingError, cancelBookingByManageToken } from "@/lib/bookings";

const cancelSchema = z.object({
  reason: z.string().trim().max(300).optional(),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params;
    const body = await request.json().catch(() => ({}));
    const parsed = cancelSchema.safeParse(body);

    const result = await cancelBookingByManageToken({
      manageToken: token,
      reason: parsed.success ? parsed.data.reason : undefined,
    });

    return NextResponse.json({
      ok: true,
      status: result.booking.status,
      depositStatus: result.booking.depositStatus,
      eligibleForRefund: result.eligibleForRefund,
      refundNote: result.refundNote,
    });
  } catch (err) {
    if (err instanceof BookingError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json(
      { error: "Could not cancel this appointment." },
      { status: 500 }
    );
  }
}
