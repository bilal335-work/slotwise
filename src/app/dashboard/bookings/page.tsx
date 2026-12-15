import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { formatDateInZone, formatMoney, formatTimeInZone } from "@/lib/format";
import { BookingStatusBadge, DepositStatusBadge } from "@/components/StatusBadge";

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
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#a84225]">
            Bookings Ledger
          </p>
          <h1 className="font-display mt-1 text-3xl font-semibold">All bookings</h1>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {STATUS_TABS.map((tab) => {
            const active = tab.key === activeFilter;
            return (
              <Link
                key={tab.key}
                href={
                  tab.key === "ALL"
                    ? "/dashboard/bookings"
                    : `/dashboard/bookings?status=${tab.key}`
                }
                className={`rounded-md border px-3 py-1.5 text-xs font-medium transition ${
                  active
                    ? "border-[#1c1917] bg-[#1c1917] text-[#faf6ef]"
                    : "border-[#ddd5c7] bg-[#fffdf9] text-[#57534e] hover:text-[#1c1917]"
                }`}
              >
                {tab.label}
              </Link>
            );
          })}
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border border-[#ddd5c7] bg-[#fffdf9]">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[#ddd5c7] bg-[#faf6ef] text-xs uppercase tracking-wider text-[#57534e]">
              <th className="px-5 py-3 font-medium">When</th>
              <th className="px-5 py-3 font-medium">Customer</th>
              <th className="px-5 py-3 font-medium">Service</th>
              <th className="px-5 py-3 font-medium">Staff</th>
              <th className="px-5 py-3 font-medium">Status</th>
              <th className="px-5 py-3 font-medium">Deposit</th>
              <th className="px-5 py-3 font-medium text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#eee7db]">
            {bookings.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-5 py-8 text-center text-[#57534e]">
                  No bookings match this filter.
                </td>
              </tr>
            ) : (
              bookings.map((booking) => (
                <tr key={booking.id} className="hover:bg-[#faf6ef]">
                  <td className="px-5 py-3.5">
                    <p className="font-mono-num text-xs font-semibold">
                      {formatDateInZone(booking.startAt, business.timezone)}
                    </p>
                    <p className="font-mono-num text-xs text-[#57534e]">
                      {formatTimeInZone(booking.startAt, business.timezone)}
                    </p>
                  </td>
                  <td className="px-5 py-3.5">
                    <p className="font-medium">{booking.customerName}</p>
                    <p className="text-xs text-[#57534e]">{booking.customerEmail}</p>
                  </td>
                  <td className="px-5 py-3.5">{booking.service.name}</td>
                  <td className="px-5 py-3.5">{booking.staff.name}</td>
                  <td className="px-5 py-3.5">
                    <BookingStatusBadge status={booking.status} />
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex flex-col items-start gap-1">
                      <span className="font-mono-num text-xs font-medium">
                        {formatMoney(booking.depositCents, business.currency)}
                      </span>
                      <DepositStatusBadge status={booking.depositStatus} />
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <Link
                      href={`/dashboard/bookings/${booking.id}`}
                      className="rounded border border-[#ddd5c7] px-2.5 py-1 text-xs font-medium hover:bg-[#f2ece1]"
                    >
                      Open
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
