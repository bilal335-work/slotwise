import Link from "next/link";
import { DateTime } from "luxon";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { formatTimeInZone, todayDateInZone } from "@/lib/format";
import { BookingStatusBadge } from "@/components/StatusBadge";

export const dynamic = "force-dynamic";

export default async function DashboardCalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const user = await getSessionUser();
  if (!user?.business) redirect("/login");
  const business = user.business;

  const { date } = await searchParams;
  const todayStr = todayDateInZone(business.timezone);
  const selectedDate =
    date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : todayStr;

  const dayStart = DateTime.fromISO(selectedDate, {
    zone: business.timezone,
  }).startOf("day");
  const safeDayStart = dayStart.isValid
    ? dayStart
    : DateTime.fromISO(todayStr, { zone: business.timezone }).startOf("day");
  const dayEnd = safeDayStart.plus({ days: 1 });

  const prevDate = safeDayStart.minus({ days: 1 }).toISODate()!;
  const nextDate = safeDayStart.plus({ days: 1 }).toISODate()!;
  const dayOfWeek = safeDayStart.weekday % 7;

  const staffList = await prisma.staffMember.findMany({
    where: { businessId: business.id, isActive: true },
    orderBy: { createdAt: "asc" },
    include: {
      workingHours: { where: { dayOfWeek } },
      breaks: true,
      daysOff: { where: { date: safeDayStart.toISODate()! } },
      bookings: {
        where: {
          startAt: {
            gte: safeDayStart.toJSDate(),
            lt: dayEnd.toJSDate(),
          },
        },
        include: { service: true },
        orderBy: { startAt: "asc" },
      },
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#a84225]">
            Staff Calendar
          </p>
          <h1 className="font-display mt-1 text-3xl font-semibold">
            {safeDayStart.toFormat("EEEE, MMMM d, yyyy")}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/dashboard/calendar?date=${prevDate}`}
            className="rounded-md border border-[#ddd5c7] bg-[#fffdf9] px-3 py-1.5 text-xs font-medium hover:bg-[#f2ece1]"
          >
            Previous day
          </Link>
          <Link
            href={`/dashboard/calendar?date=${todayStr}`}
            className="rounded-md border border-[#ddd5c7] bg-[#fffdf9] px-3 py-1.5 text-xs font-medium hover:bg-[#f2ece1]"
          >
            Today
          </Link>
          <Link
            href={`/dashboard/calendar?date=${nextDate}`}
            className="rounded-md border border-[#ddd5c7] bg-[#fffdf9] px-3 py-1.5 text-xs font-medium hover:bg-[#f2ece1]"
          >
            Next day
          </Link>
          <form method="GET" action="/dashboard/calendar" className="flex items-center gap-1.5">
            <input
              type="date"
              name="date"
              defaultValue={safeDayStart.toISODate()!}
              className="rounded-md border border-[#ddd5c7] bg-[#fffdf9] px-2.5 py-1.5 font-mono-num text-xs"
            />
            <button
              type="submit"
              className="rounded-md bg-[#1c1917] px-3 py-1.5 text-xs font-medium text-[#faf6ef]"
            >
              Go
            </button>
          </form>
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {staffList.map((staff) => {
          const wh = staff.workingHours[0];
          const dayOff = staff.daysOff[0];
          const activeBreaks = staff.breaks.filter(
            (b) => b.dayOfWeek === null || b.dayOfWeek === dayOfWeek
          );

          return (
            <section
              key={staff.id}
              className="flex flex-col rounded-lg border border-[#ddd5c7] bg-[#fffdf9]"
            >
              <div className="border-b border-[#ddd5c7] px-5 py-4">
                <h2 className="font-display text-lg font-semibold">{staff.name}</h2>
                <p className="text-xs text-[#57534e]">{staff.roleTitle}</p>
                <div className="mt-2 font-mono-num text-xs">
                  {dayOff ? (
                    <span className="rounded bg-[#a84225]/10 px-2 py-0.5 text-[#a84225]">
                      Day off: {dayOff.reason}
                    </span>
                  ) : wh && wh.isWorking ? (
                    <span className="text-[#214e3e]">
                      Shift: {wh.startTime} - {wh.endTime}
                    </span>
                  ) : (
                    <span className="text-[#57534e]">Not scheduled to work</span>
                  )}
                </div>
                {!dayOff && wh?.isWorking && activeBreaks.length > 0 && (
                  <p className="mt-1 font-mono-num text-[11px] text-[#57534e]">
                    Break: {activeBreaks.map((b) => `${b.startTime}-${b.endTime} (${b.label})`).join(", ")}
                  </p>
                )}
              </div>

              <div className="flex-1 divide-y divide-[#eee7db] p-4">
                {staff.bookings.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[#57534e]">
                    No bookings on this day.
                  </p>
                ) : (
                  staff.bookings.map((booking) => (
                    <Link
                      key={booking.id}
                      href={`/dashboard/bookings/${booking.id}`}
                      className="block rounded px-2 py-3 transition hover:bg-[#faf6ef]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-num text-xs font-semibold">
                          {formatTimeInZone(booking.startAt, business.timezone)} -{" "}
                          {formatTimeInZone(booking.endAt, business.timezone)}
                        </span>
                        <BookingStatusBadge status={booking.status} />
                      </div>
                      <p className="mt-1 text-sm font-medium">{booking.customerName}</p>
                      <p className="text-xs text-[#57534e]">{booking.service.name}</p>
                    </Link>
                  ))
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
