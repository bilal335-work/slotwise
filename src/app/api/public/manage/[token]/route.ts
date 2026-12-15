import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;
  const booking = await prisma.booking.findUnique({
    where: { manageToken: token },
    include: {
      business: true,
      service: true,
      staff: true,
      reminders: { orderBy: { scheduledFor: "asc" } },
    },
  });

  if (!booking) {
    return NextResponse.json({ error: "Booking link not found." }, { status: 404 });
  }

  return NextResponse.json({ booking });
}
