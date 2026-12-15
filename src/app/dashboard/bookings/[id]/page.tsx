import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import {
  formatDateTimeInZone,
  formatDuration,
  formatMoney,
} from "@/lib/format";
import { BookingStatusBadge, DepositStatusBadge } from "@/components/StatusBadge";
import { BookingActionsClient } from "@/components/BookingActionsClient";

export const dynamic = "force-dynamic";

export default async function DashboardBookingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getSessionUser();
  if (!user?.business) redirect("/login");
  const business = user.business;

  const { id } = await params;
  const booking = await prisma.booking.findFirst({
    where: { id, businessId: business.id },
    include: {
      service: true,
      staff: true,
      reminders: { orderBy: { scheduledFor: "asc" } },
    },
  });

  if (!booking) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/dashboard/bookings"
            className="text-xs font-medium text-[#57534e] hover:text-[#1c1917]"
          >
            &larr; Back to bookings
          </Link>
          <h1 className="font-display mt-1 text-3xl font-semibold">
            {booking.customerName}
          </h1>
          <p className="mt-1 font-mono-num text-xs text-[#57534e]">
            Booking ID: {booking.id}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <BookingStatusBadge status={booking.status} />
          <DepositStatusBadge status={booking.depositStatus} />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <section className="rounded-lg border border-[#ddd5c7] bg-[#fffdf9] p-6">
            <h2 className="font-display text-xl font-semibold">Appointment details</h2>
            <dl className="mt-4 grid gap-4 border-t border-[#ddd5c7] pt-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs uppercase tracking-wider text-[#57534e]">
                  Service
                </dt>
                <dd className="mt-1 font-medium">
                  {booking.service.name} ({formatDuration(booking.service.durationMinutes)})
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-[#57534e]">
                  Assigned staff
                </dt>
                <dd className="mt-1 font-medium">
                  {booking.staff.name} · {booking.staff.roleTitle}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs uppercase tracking-wider text-[#57534e]">
                  Scheduled time
                </dt>
                <dd className="mt-1 font-mono-num font-medium">
                  {formatDateTimeInZone(booking.startAt, business.timezone)}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-[#57534e]">
                  Customer email
                </dt>
                <dd className="mt-1">{booking.customerEmail}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-[#57534e]">
                  Phone
                </dt>
                <dd className="mt-1 font-mono-num">
                  {booking.customerPhone || "Not provided"}
                </dd>
              </div>
              {booking.notes && (
                <div className="sm:col-span-2">
                  <dt className="text-xs uppercase tracking-wider text-[#57534e]">
                    Customer notes
                  </dt>
                  <dd className="mt-1 rounded border border-[#ddd5c7] bg-[#faf6ef] p-3 text-xs">
                    {booking.notes}
                  </dd>
                </div>
              )}
            </dl>

            <div className="mt-6 border-t border-[#ddd5c7] pt-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#57534e]">
                Owner status actions
              </p>
              <BookingActionsClient
                bookingId={booking.id}
                currentStatus={booking.status}
              />
              {booking.status !== "CONFIRMED" && (
                <p className="text-xs text-[#57534e]">
                  Status is finalized as {booking.status.toLowerCase()}.
                  {booking.cancellationReason
                    ? ` Reason: ${booking.cancellationReason}`
                    : ""}
                </p>
              )}
            </div>
          </section>

          <section className="rounded-lg border border-[#ddd5c7] bg-[#fffdf9] p-6">
            <h2 className="font-display text-xl font-semibold">
              Scheduled email reminders
            </h2>
            <div className="mt-3 divide-y divide-[#eee7db] text-sm">
              {booking.reminders.map((reminder) => (
                <div key={reminder.id} className="py-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-num text-xs font-semibold">
                      {reminder.type}
                    </span>
                    <span className="rounded border border-[#ddd5c7] bg-[#f2ece1] px-2 py-0.5 font-mono-num text-[11px]">
                      {reminder.status}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#57534e]">
                    Scheduled:{" "}
                    {formatDateTimeInZone(reminder.scheduledFor, business.timezone)}
                  </p>
                  {reminder.deliveryNote && (
                    <p className="mt-1 font-mono-num text-[11px] text-[#57534e]">
                      {reminder.deliveryNote}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>

        <aside className="space-y-6 lg:col-span-5">
          <section className="rounded-lg border border-[#ddd5c7] bg-[#fffdf9] p-6">
            <h2 className="font-display text-xl font-semibold">Deposit &amp; payment</h2>
            <dl className="mt-4 space-y-3 border-t border-[#ddd5c7] pt-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-[#57534e]">Service price</dt>
                <dd className="font-mono-num font-medium">
                  {formatMoney(booking.priceCents, business.currency)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#57534e]">Deposit</dt>
                <dd className="font-mono-num font-semibold">
                  {formatMoney(booking.depositCents, business.currency)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#57534e]">Balance due at shop</dt>
                <dd className="font-mono-num">
                  {formatMoney(
                    Math.max(0, booking.priceCents - booking.depositCents),
                    business.currency
                  )}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#57534e]">Provider</dt>
                <dd className="font-mono-num text-xs">{booking.paymentProvider}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#57534e]">Reference</dt>
                <dd className="font-mono-num text-xs text-[#57534e]">
                  {booking.paymentReference}
                </dd>
              </div>
            </dl>
          </section>

          <section className="rounded-lg border border-[#ddd5c7] bg-[#f2ece1] p-6">
            <h2 className="font-display text-lg font-semibold">Customer manage link</h2>
            <p className="mt-1 text-xs leading-relaxed text-[#57534e]">
              Customers use this private link to reschedule or cancel within your{" "}
              {business.cancellationWindowHours}-hour policy window.
            </p>
            <Link
              href={`/manage/${booking.manageToken}`}
              className="mt-4 inline-flex items-center rounded-md bg-[#1c1917] px-4 py-2 text-xs font-semibold text-[#faf6ef] transition hover:bg-[#332e2a]"
            >
              Open customer manage page
            </Link>
          </section>
        </aside>
      </div>
    </div>
  );
}
