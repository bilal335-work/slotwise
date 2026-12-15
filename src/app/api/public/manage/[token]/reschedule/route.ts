import { NextResponse } from "next/server";
import { z } from "zod";
import { BookingError, rescheduleBookingByManageToken } from "@/lib/bookings";

const rescheduleSchema = z.object({
  startAt: z.string().min(1, "Please pick a new time slot."),
  staffId: z.string().optional(),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params;
    const body = await request.json();
    const parsed = rescheduleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid reschedule request." },
        { status: 400 }
      );
    }

    const booking = await rescheduleBookingByManageToken({
      manageToken: token,
      newStartAtIso: parsed.data.startAt,
      staffId: parsed.data.staffId,
    });

    return NextResponse.json({
      ok: true,
      startAt: booking.startAt.toISOString(),
      endAt: booking.endAt.toISOString(),
      staffName: booking.staff.name,
    });
  } catch (err) {
    if (err instanceof BookingError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json(
      { error: "Could not reschedule this appointment." },
      { status: 500 }
    );
  }
}
