import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import {
  formatDateTimeInZone,
  formatDuration,
  formatMoney,
  reminderStatusLabel,
  reminderTypeLabel,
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
    <div className="space-y-4">
      <div className="sw-card flex flex-wrap items-center justify-between gap-4 p-4 sm:px-6">
        <div>
          <Link
            href={backHref}
            className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#5c5969] transition-all duration-300 ease-out hover:text-[#ad4278]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to bookings
          </Link>
          <h2 className="mt-1 text-[22px] font-medium tracking-[-0.02em] text-[#16141f]">
            {booking.customerName}
          </h2>
          <p className="mt-0.5 font-mono-num text-[11.5px] text-[#8f8c9c]">
            Booking ID: {booking.id}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <BookingStatusBadge status={booking.status} />
          <DepositStatusBadge status={booking.depositStatus} />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          <section className="sw-card p-5 sm:p-6">
            <h3 className="text-[16px] font-medium text-[#16141f]">
              Appointment details
            </h3>
            <dl className="sw-inset mt-4 grid gap-4 p-4 text-[13.5px] sm:grid-cols-2">
              <div>
                <dt className="text-[12px] text-[#5c5969]">Service</dt>
                <dd className="mt-1 font-semibold text-[#16141f]">
                  {booking.service.name} ({formatDuration(booking.service.durationMinutes)})
                </dd>
              </div>
              <div>
                <dt className="text-[12px] text-[#5c5969]">Assigned staff</dt>
                <dd className="mt-1 font-semibold text-[#16141f]">
                  {booking.staff.name} · {booking.staff.roleTitle}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-[12px] text-[#5c5969]">Scheduled time</dt>
                <dd className="mt-1 font-mono-num font-semibold text-[#ad4278]">
                  {formatDateTimeInZone(booking.startAt, business.timezone)}
                </dd>
              </div>
              <div>
                <dt className="text-[12px] text-[#5c5969]">Customer email</dt>
                <dd className="mt-1 text-[#16141f]">{booking.customerEmail}</dd>
              </div>
              <div>
                <dt className="text-[12px] text-[#5c5969]">Phone</dt>
                <dd className="mt-1 font-mono-num text-[#16141f]">
                  {booking.customerPhone || "Not provided"}
                </dd>
              </div>
              {booking.notes && (
                <div className="sm:col-span-2">
                  <dt className="text-[12px] text-[#5c5969]">Customer notes</dt>
                  <dd className="mt-1 rounded-[12px] bg-white p-3 text-[12.5px] text-[#16141f]">
                    {booking.notes}
                  </dd>
                </div>
              )}
            </dl>

            <div className="mt-5 border-t border-[#f0edf4] pt-4">
              <p className="mb-2.5 text-[12px] font-medium text-[#5c5969]">
                Owner status actions
              </p>
              <BookingActionsClient
                bookingId={booking.id}
                currentStatus={booking.status}
              />
              {booking.status !== "CONFIRMED" && (
                <p className="text-[12.5px] text-[#5c5969]">
                  Status is finalized as {booking.status.toLowerCase()}.
                  {booking.cancellationReason
                    ? ` Reason: ${booking.cancellationReason}`
                    : ""}
                </p>
              )}
            </div>
          </section>

          <section className="sw-card p-5 sm:p-6">
            <h3 className="text-[16px] font-medium text-[#16141f]">
              Scheduled email reminders
            </h3>
            <div className="mt-3 divide-y divide-[#f0edf4] text-[13.5px]">
              {booking.reminders.map((reminder) => (
                <div key={reminder.id} className="py-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#16141f]">
                      {reminderTypeLabel(reminder.type)}
                    </span>
                    <span className="rounded-full bg-[#f5f3f7] px-2.5 py-0.5 text-[11.5px] font-medium text-[#5c5969]">
                      {reminderStatusLabel(reminder.status)}
                    </span>
                  </div>
                  <p className="mt-1 font-mono-num text-[12px] text-[#8f8c9c]">
                    Scheduled:{" "}
                    {formatDateTimeInZone(reminder.scheduledFor, business.timezone)}
                  </p>
                  {reminder.deliveryNote && (
                    <p className="mt-1 text-[12px] text-[#5c5969]">
                      {reminder.deliveryNote}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>

        <aside className="space-y-4 lg:col-span-4">
          <section className="sw-card p-5 sm:p-6">
            <h3 className="text-[16px] font-medium text-[#16141f]">
              Deposit &amp; payment
            </h3>
            <dl className="mt-4 space-y-3 border-t border-[#f0edf4] pt-4 text-[13.5px]">
              <div className="flex justify-between">
                <dt className="text-[#5c5969]">Service price</dt>
                <dd className="font-mono-num font-semibold text-[#16141f]">
                  {formatMoney(booking.priceCents, business.currency)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#5c5969]">Deposit</dt>
                <dd className="font-mono-num font-semibold text-[#ad4278]">
                  {formatMoney(booking.depositCents, business.currency)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#5c5969]">Balance due at shop</dt>
                <dd className="font-mono-num font-medium text-[#16141f]">
                  {formatMoney(
                    Math.max(0, booking.priceCents - booking.depositCents),
                    business.currency
                  )}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#5c5969]">Provider</dt>
                <dd className="font-mono-num text-[12px] font-medium text-[#16141f]">
                  {booking.paymentProvider === "DEMO" ? "Local Hold" : booking.paymentProvider}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#5c5969]">Reference</dt>
                <dd className="font-mono-num truncate text-[12px] text-[#8f8c9c]">
                  {booking.paymentReference}
                </dd>
              </div>
            </dl>
          </section>

          <section className="rounded-[22px] bg-gradient-to-br from-[#3a1b2d] to-[#5a2243] p-6 text-white">
            <h3 className="text-[16px] font-medium">Customer manage link</h3>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-white/75">
              Customers use this private link to reschedule or cancel within your{" "}
              {business.cancellationWindowHours}-hour policy window.
            </p>
            <Link
              href={`/manage/${booking.manageToken}`}
              className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-[12.5px] font-semibold text-[#3a1b2d] transition-all duration-300 ease-out hover:bg-[#faf0f4]"
            >
              Open customer manage page
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </section>
        </aside>
      </div>
    </div>
  );
}
