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

const VALID_STATUS_KEYS = new Set([
  "ALL",
  "CONFIRMED",
  "COMPLETED",
  "NO_SHOW",
  "CANCELLED",
]);

export default async function DashboardBookingDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ status?: string }>;
}) {
  const user = await getSessionUser();
  if (!user?.business) redirect("/login");
  const business = user.business;

  const [{ id }, { status }] = await Promise.all([params, searchParams]);
  const validatedStatus =
    status && VALID_STATUS_KEYS.has(status) && status !== "ALL" ? status : null;
  const backHref = validatedStatus
    ? `/dashboard/bookings?status=${validatedStatus}`
    : "/dashboard/bookings";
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
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#e2d7cf] pb-5">
        <div>
          <Link
            href={backHref}
            className="text-xs font-medium text-[#6f5f63] hover:text-[#241419]"
          >
            &larr; Back to bookings
          </Link>
          <h1 className="font-display mt-1 text-3xl font-extrabold tracking-tight text-[#241419]">
            {booking.customerName}
          </h1>
          <p className="mt-1 font-mono-num text-xs text-[#6f5f63]">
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
          <section className="rounded-sm border border-[#e2d7cf] bg-[#ffffff] p-6">
            <h2 className="font-display text-xl font-bold tracking-tight text-[#241419]">
              Appointment details
            </h2>
            <dl className="mt-4 grid gap-4 border-t border-[#e2d7cf] pt-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-[11px] uppercase tracking-wider text-[#6f5f63]">
                  Service
                </dt>
                <dd className="mt-1 font-medium text-[#241419]">
                  {booking.service.name} ({formatDuration(booking.service.durationMinutes)})
                </dd>
              </div>
              <div>
                <dt className="text-[11px] uppercase tracking-wider text-[#6f5f63]">
                  Assigned staff
                </dt>
                <dd className="mt-1 font-medium text-[#241419]">
                  {booking.staff.name} · {booking.staff.roleTitle}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-[11px] uppercase tracking-wider text-[#6f5f63]">
                  Scheduled time
                </dt>
                <dd className="mt-1 font-mono-num font-medium text-[#241419]">
                  {formatDateTimeInZone(booking.startAt, business.timezone)}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] uppercase tracking-wider text-[#6f5f63]">
                  Customer email
                </dt>
                <dd className="mt-1 text-[#241419]">{booking.customerEmail}</dd>
              </div>
              <div>
                <dt className="text-[11px] uppercase tracking-wider text-[#6f5f63]">
                  Phone
                </dt>
                <dd className="mt-1 font-mono-num text-[#241419]">
                  {booking.customerPhone || "Not provided"}
                </dd>
              </div>
              {booking.notes && (
                <div className="sm:col-span-2">
                  <dt className="text-[11px] uppercase tracking-wider text-[#6f5f63]">
                    Customer notes
                  </dt>
                  <dd className="mt-1 rounded-sm border border-[#e2d7cf] bg-[#fbf9f6] p-3 text-xs text-[#241419]">
                    {booking.notes}
                  </dd>
                </div>
              )}
            </dl>

            <div className="mt-6 border-t border-[#e2d7cf] pt-4">
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#6f5f63]">
                Owner status actions
              </p>
              <BookingActionsClient
                bookingId={booking.id}
                currentStatus={booking.status}
              />
              {booking.status !== "CONFIRMED" && (
                <p className="text-xs text-[#6f5f63]">
                  Status is finalized as {booking.status.toLowerCase()}.
                  {booking.cancellationReason
                    ? ` Reason: ${booking.cancellationReason}`
                    : ""}
                </p>
              )}
            </div>
          </section>

          <section className="rounded-sm border border-[#e2d7cf] bg-[#ffffff] p-6">
            <h2 className="font-display text-xl font-bold tracking-tight text-[#241419]">
              Scheduled email reminders
            </h2>
            <div className="mt-3 divide-y divide-[#e2d7cf] text-sm">
              {booking.reminders.map((reminder) => (
                <div key={reminder.id} className="py-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-num text-xs font-semibold text-[#241419]">
                      {reminder.type}
                    </span>
                    <span className="rounded-[2px] border border-[#e2d7cf] bg-[#f4efe8] px-2 py-0.5 font-mono-num text-[11px] text-[#6f5f63]">
                      {reminder.status}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#6f5f63]">
                    Scheduled:{" "}
                    {formatDateTimeInZone(reminder.scheduledFor, business.timezone)}
                  </p>
                  {reminder.deliveryNote && (
                    <p className="mt-1 font-mono-num text-[11px] text-[#6f5f63]">
                      {reminder.deliveryNote}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>

        <aside className="space-y-6 lg:col-span-5">
          <section className="rounded-sm border border-[#e2d7cf] bg-[#ffffff] p-6">
            <h2 className="font-display text-xl font-bold tracking-tight text-[#241419]">
              Deposit &amp; payment
            </h2>
            <dl className="mt-4 space-y-3 border-t border-[#e2d7cf] pt-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-[#6f5f63]">Service price</dt>
                <dd className="font-mono-num font-medium text-[#241419]">
                  {formatMoney(booking.priceCents, business.currency)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#6f5f63]">Deposit</dt>
                <dd className="font-mono-num font-semibold text-[#241419]">
                  {formatMoney(booking.depositCents, business.currency)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#6f5f63]">Balance due at shop</dt>
                <dd className="font-mono-num text-[#241419]">
                  {formatMoney(
                    Math.max(0, booking.priceCents - booking.depositCents),
                    business.currency
                  )}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#6f5f63]">Provider</dt>
                <dd className="font-mono-num text-xs text-[#241419]">
                  {booking.paymentProvider}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#6f5f63]">Reference</dt>
                <dd className="font-mono-num truncate text-xs text-[#6f5f63]">
                  {booking.paymentReference}
                </dd>
              </div>
            </dl>
          </section>

          <section className="rounded-sm border border-[#e2d7cf] border-l-4 border-l-[#b08a3c] bg-[#f4efe8] p-6">
            <h2 className="font-display text-lg font-bold tracking-tight text-[#241419]">
              Customer manage link
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#6f5f63]">
              Customers use this private link to reschedule or cancel within your{" "}
              {business.cancellationWindowHours}-hour policy window.
            </p>
            <Link
              href={`/manage/${booking.manageToken}`}
              className="mt-4 inline-flex items-center rounded-sm bg-[#5c1a24] px-4 py-2 text-xs font-semibold text-[#fbf9f6] transition hover:bg-[#47131c]"
            >
              Open customer manage page
            </Link>
          </section>
        </aside>
      </div>
    </div>
  );
}
