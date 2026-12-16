import Link from "next/link";
import { notFound } from "next/navigation";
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
    <div className="min-h-screen bg-paper text-ink">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-[3px] text-xs text-ink-2 transition hover:text-ink"
          >
            <Logo size={18} />
            <span className="font-mono-num uppercase tracking-[0.12em]">
              Slotwise
            </span>
          </Link>
          <Link
            href={`/b/${booking.business.slug}`}
            className="font-mono-num text-xs font-medium text-ink underline hover:text-accent"
          >
            {booking.business.name}
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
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
  );
}
