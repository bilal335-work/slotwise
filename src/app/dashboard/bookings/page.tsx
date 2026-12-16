import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { formatDateInZone, formatMoney, formatTimeInZone } from "@/lib/format";
import { BookingStatusBadge, DepositStatusBadge } from "@/components/StatusBadge";
import { BookingStatusTabs } from "@/components/BookingStatusTabs";
import {
  BookingOpenLink,
  BookingsScrollRestore,
} from "@/components/BookingsScrollManager";

export const dynamic = "force-dynamic";

const STATUS_TABS = [
  { key: "ALL", label: "All" },
  { key: "CONFIRMED", label: "Confirmed" },
  { key: "COMPLETED", label: "Completed" },
  { key: "NO_SHOW", label: "No-show" },
  { key: "CANCELLED", label: "Cancelled" },
];

export default async function DashboardBookingsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const user = await getSessionUser();
  if (!user?.business) redirect("/login");
  const business = user.business;

  const { status } = await searchParams;
  const activeFilter =
    status && STATUS_TABS.some((t) => t.key === status) ? status : "ALL";

  const bookings = await prisma.booking.findMany({
    where: {
      businessId: business.id,
      ...(activeFilter !== "ALL" ? { status: activeFilter } : {}),
    },
    include: {
      service: true,
      staff: true,
    },
    orderBy: { startAt: "desc" },
  });

  return (
    <div className="space-y-6">
      <BookingsScrollRestore />
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-accent">
            Bookings Ledger
          </p>
          <h1 className="font-display mt-1 text-3xl tracking-tight text-ink">
            All bookings
          </h1>
        </div>

        <BookingStatusTabs tabs={STATUS_TABS} activeFilter={activeFilter} />
      </div>

      <div className="overflow-x-auto rounded-[3px] border border-line bg-surface">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-line bg-paper text-[11px] uppercase tracking-wider text-ink-2">
              <th className="px-5 py-3 font-semibold">When</th>
              <th className="px-5 py-3 font-semibold">Customer</th>
              <th className="px-5 py-3 font-semibold">Service</th>
              <th className="px-5 py-3 font-semibold">Staff</th>
              <th className="px-5 py-3 font-semibold">Status</th>
              <th className="px-5 py-3 font-semibold">Deposit</th>
              <th className="px-5 py-3 text-right font-semibold">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {bookings.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-5 py-8 text-center text-ink-2">
                  {activeFilter === "ALL" ? (
                    <div className="space-y-2">
                      <p>No bookings yet.</p>
                      <p className="text-xs">
                        Share your booking page to receive your first appointment:{" "}
                        <Link
                          href={`/b/${business.slug}`}
                          className="font-medium text-accent underline hover:text-teal"
                        >
                          Open /b/{business.slug}
                        </Link>
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <p>
                        No bookings match the{" "}
                        <span className="font-medium text-ink">
                          {STATUS_TABS.find((t) => t.key === activeFilter)?.label ??
                            activeFilter}
                        </span>{" "}
                        status.
                      </p>
                      <p className="text-xs">
                        <Link
                          href="/dashboard/bookings"
                          className="font-medium text-accent underline hover:text-teal"
                        >
                          Clear filter to show all bookings
                        </Link>
                      </p>
                    </div>
                  )}
                </td>
              </tr>
            ) : (
              bookings.map((booking) => {
                const detailHref =
                  activeFilter !== "ALL"
                    ? `/dashboard/bookings/${booking.id}?status=${activeFilter}`
                    : `/dashboard/bookings/${booking.id}`;
                return (
                  <tr key={booking.id} className="hover:bg-paper">
                    <td className="px-5 py-3.5">
                      <p className="font-mono-num text-xs font-semibold text-ink">
                        {formatDateInZone(booking.startAt, business.timezone)}
                      </p>
                      <p className="font-mono-num text-xs text-ink-2">
                        {formatTimeInZone(booking.startAt, business.timezone)}
                      </p>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-ink">{booking.customerName}</p>
                      <p className="text-xs text-ink-2">{booking.customerEmail}</p>
                    </td>
                    <td className="px-5 py-3.5 text-ink">{booking.service.name}</td>
                    <td className="px-5 py-3.5 text-ink">{booking.staff.name}</td>
                    <td className="px-5 py-3.5">
                      <BookingStatusBadge status={booking.status} />
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex flex-col items-start gap-1">
                        <span className="font-mono-num text-xs font-medium text-ink">
                          {formatMoney(booking.depositCents, business.currency)}
                        </span>
                        <DepositStatusBadge status={booking.depositStatus} />
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <BookingOpenLink
                        href={detailHref}
                        className="rounded-[3px] border border-line bg-surface px-2.5 py-1 text-xs font-medium text-ink transition hover:bg-surface-2"
                      >
                        Open
                      </BookingOpenLink>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
