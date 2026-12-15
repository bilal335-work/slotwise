import { NextResponse } from "next/server";
import { z } from "zod";
import { BookingError, createBookingAtomic } from "@/lib/bookings";

const createBookingSchema = z.object({
  serviceId: z.string().min(1, "Please select a service."),
  staffId: z.string().min(1).default("any"),
  startAt: z.string().min(1, "Please pick an appointment time."),
  customerName: z.string().trim().min(2, "Please enter your full name.").max(100),
  customerEmail: z.string().trim().email("Please enter a valid email address."),
  customerPhone: z.string().trim().max(30).optional(),
  notes: z.string().trim().max(500).optional(),
  stripePaymentIntentId: z.string().optional(),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const body = await request.json();
    const parsed = createBookingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid booking details." },
        { status: 400 }
      );
    }

    const booking = await createBookingAtomic({
      businessSlug: slug,
      serviceId: parsed.data.serviceId,
      staffId: parsed.data.staffId,
      startAtIso: parsed.data.startAt,
      customerName: parsed.data.customerName,
      customerEmail: parsed.data.customerEmail,
      customerPhone: parsed.data.customerPhone,
      notes: parsed.data.notes,
      stripePaymentIntentId: parsed.data.stripePaymentIntentId,
    });

    return NextResponse.json(
      {
        booking: {
          id: booking.id,
          manageToken: booking.manageToken,
          startAt: booking.startAt.toISOString(),
          endAt: booking.endAt.toISOString(),
          status: booking.status,
          depositCents: booking.depositCents,
          depositStatus: booking.depositStatus,
          paymentProvider: booking.paymentProvider,
          paymentReference: booking.paymentReference,
          staffName: booking.staff.name,
          serviceName: booking.service.name,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof BookingError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json(
      { error: "We couldn't complete your booking. Please try again." },
      { status: 500 }
    );
  }
}
