import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/db";
import { todayDateInZone } from "@/lib/format";
import { ManageBookingClient } from "@/components/ManageBookingClient";
import { Logo } from "@/components/Logo";

export const dynamic = "force-dynamic";

export default async function ManageBookingPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  const booking = await prisma.booking.findUnique({
    where: { manageToken: token },
    include: {
      business: {
        include: {
          staff: {
            where: { isActive: true },
            orderBy: { createdAt: "asc" },
          },
        },
      },
      service: true,
      staff: true,
      reminders: { orderBy: { scheduledFor: "asc" } },
    },
  });

  if (!booking) {
    notFound();
  }

  const now = new Date();
  const hoursUntilStart = (booking.startAt.getTime() - now.getTime()) / 3_600_000;
  const eligibleForRefund = hoursUntilStart >= booking.business.cancellationWindowHours;
  const canModifyOnline =
    booking.status === "CONFIRMED" && booking.startAt.getTime() > now.getTime();

  return (
    <div className="min-h-screen w-full bg-[#e8e6eb] p-2 text-[#16141f] sm:p-3 xl:p-4">
      <div className="min-h-[calc(100vh-16px)] w-full rounded-[26px] bg-[#f3f3f6] p-3 sm:min-h-[calc(100vh-24px)] sm:rounded-[30px] sm:p-4 xl:min-h-[calc(100vh-32px)] xl:px-5 xl:py-5">
      <header className="flex items-center justify-between gap-4">
        <div className="flex h-[52px] items-center gap-3 rounded-full bg-white pl-2.5 pr-4">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <Logo size={32} />
              <span className="text-[15.5px] font-semibold tracking-[-0.02em] text-[#16141f]">
                Slotwise
              </span>
            </Link>
            <span className="hidden h-4 w-px bg-[#e8e5ec] sm:inline-block" aria-hidden="true" />
            <span className="hidden text-[13px] font-medium text-[#5c5969] sm:inline">
              Manage Booking
            </span>
        </div>

        <Link
          href={`/b/${booking.business.slug}`}
          className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-4 text-[13px] font-medium text-[#16141f] transition-all duration-300 ease-out hover:bg-[#faf0f4] hover:text-[#ad4278]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          {booking.business.name}
        </Link>
      </header>

      <main className="mt-5 w-full">
        <ManageBookingClient
          manageToken={token}
          booking={{
            id: booking.id,
            status: booking.status,
            startAtIso: booking.startAt.toISOString(),
            endAtIso: booking.endAt.toISOString(),
            customerName: booking.customerName,
            customerEmail: booking.customerEmail,
            customerPhone: booking.customerPhone,
            notes: booking.notes,
            priceCents: booking.priceCents,
            depositCents: booking.depositCents,
            depositStatus: booking.depositStatus,
            paymentProvider: booking.paymentProvider,
            paymentReference: booking.paymentReference,
            cancellationReason: booking.cancellationReason,
          }}
          business={{
            name: booking.business.name,
            slug: booking.business.slug,
            address: booking.business.address,
            phone: booking.business.phone,
            timezone: booking.business.timezone,
            currency: booking.business.currency,
            maxAdvanceDays: booking.business.maxAdvanceDays,
            cancellationWindowHours: booking.business.cancellationWindowHours,
            isDemo: booking.business.isDemo,
          }}
          service={{
            id: booking.service.id,
            name: booking.service.name,
            durationMinutes: booking.service.durationMinutes,
          }}
          staff={{
            id: booking.staff.id,
            name: booking.staff.name,
            roleTitle: booking.staff.roleTitle,
          }}
          allStaff={booking.business.staff.map((s) => ({
            id: s.id,
            name: s.name,
            roleTitle: s.roleTitle,
          }))}
          reminders={booking.reminders.map((r) => ({
            id: r.id,
            type: r.type,
            status: r.status,
            scheduledForIso: r.scheduledFor.toISOString(),
            sentAtIso: r.sentAt ? r.sentAt.toISOString() : null,
            deliveryNote: r.deliveryNote,
          }))}
          todayDate={todayDateInZone(booking.business.timezone)}
          eligibleForRefund={eligibleForRefund}
          canModifyOnline={canModifyOnline}
        />
      </main>
      </div>
    </div>
  );
}
