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
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#e2d7cf] pb-5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#5c1a24]">
            Bookings Ledger
          </p>
          <h1 className="font-display mt-1 text-3xl font-extrabold tracking-tight text-[#241419]">
            All bookings
          </h1>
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
                className={`rounded-sm border px-3 py-1.5 text-xs font-medium transition ${
                  active
                    ? "border-[#5c1a24] bg-[#5c1a24] text-[#fbf9f6]"
                    : "border-[#e2d7cf] bg-[#ffffff] text-[#6f5f63] hover:text-[#241419]"
                }`}
              >
                {tab.label}
              </Link>
            );
          })}
        </div>
      </div>

      <div className="overflow-x-auto rounded-sm border border-[#e2d7cf] bg-[#ffffff]">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[#e2d7cf] bg-[#fbf9f6] text-[11px] uppercase tracking-wider text-[#6f5f63]">
              <th className="px-5 py-3 font-semibold">When</th>
              <th className="px-5 py-3 font-semibold">Customer</th>
              <th className="px-5 py-3 font-semibold">Service</th>
              <th className="px-5 py-3 font-semibold">Staff</th>
              <th className="px-5 py-3 font-semibold">Status</th>
              <th className="px-5 py-3 font-semibold">Deposit</th>
              <th className="px-5 py-3 text-right font-semibold">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e2d7cf]">
            {bookings.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-5 py-8 text-center text-[#6f5f63]">
                  No bookings match this filter.
                </td>
              </tr>
            ) : (
              bookings.map((booking) => (
                <tr key={booking.id} className="hover:bg-[#fbf9f6]">
                  <td className="px-5 py-3.5">
                    <p className="font-mono-num text-xs font-semibold text-[#241419]">
                      {formatDateInZone(booking.startAt, business.timezone)}
                    </p>
                    <p className="font-mono-num text-xs text-[#6f5f63]">
                      {formatTimeInZone(booking.startAt, business.timezone)}
                    </p>
                  </td>
                  <td className="px-5 py-3.5">
                    <p className="font-medium text-[#241419]">{booking.customerName}</p>
                    <p className="text-xs text-[#6f5f63]">{booking.customerEmail}</p>
                  </td>
                  <td className="px-5 py-3.5 text-[#241419]">{booking.service.name}</td>
                  <td className="px-5 py-3.5 text-[#241419]">{booking.staff.name}</td>
                  <td className="px-5 py-3.5">
                    <BookingStatusBadge status={booking.status} />
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex flex-col items-start gap-1">
                      <span className="font-mono-num text-xs font-medium text-[#241419]">
                        {formatMoney(booking.depositCents, business.currency)}
                      </span>
                      <DepositStatusBadge status={booking.depositStatus} />
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <Link
                      href={`/dashboard/bookings/${booking.id}`}
                      className="rounded-[2px] border border-[#e2d7cf] bg-[#ffffff] px-2.5 py-1 text-xs font-medium text-[#241419] transition hover:bg-[#f4efe8]"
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
