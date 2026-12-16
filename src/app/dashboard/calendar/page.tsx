import Link from "next/link";
import { DateTime } from "luxon";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { formatTimeInZone, todayDateInZone } from "@/lib/format";
import { BookingStatusBadge } from "@/components/StatusBadge";

export const dynamic = "force-dynamic";

const HOUR_PX = 68;

function parseHhMmToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

interface CalendarBooking {
  id: string;
  startAt: Date;
  endAt: Date;
  customerName: string;
  status: string;
  service: { name: string };
}

interface PositionedBooking {
  booking: CalendarBooking;
  startMin: number;
  endMin: number;
  lane: number;
  totalLanes: number;
}

function layoutBookingsForRuler(
  bookings: CalendarBooking[],
  timezone: string
): PositionedBooking[] {
  const items = bookings.map((booking) => {
    const s = DateTime.fromJSDate(booking.startAt, { zone: timezone });
    const e = DateTime.fromJSDate(booking.endAt, { zone: timezone });
    const startMin = s.hour * 60 + s.minute;
    const rawEndMin = e.hour * 60 + e.minute;
    const endMin = Math.max(startMin + 25, rawEndMin);
    return { booking, startMin, endMin };
  });

  const activeEndByLane: number[] = [];
  const temp: Array<{ booking: CalendarBooking; startMin: number; endMin: number; lane: number }> = [];

  for (const item of items) {
    let assigned = activeEndByLane.findIndex((end) => end <= item.startMin);
    if (assigned === -1) {
      assigned = activeEndByLane.length;
      activeEndByLane.push(item.endMin);
    } else {
      activeEndByLane[assigned] = item.endMin;
    }
    temp.push({ ...item, lane: assigned });
  }

  return temp.map((item) => {
    const overlapping = temp.filter(
      (other) => other.startMin < item.endMin && other.endMin > item.startMin
    );
    const maxLane = Math.max(...overlapping.map((o) => o.lane), 0);
    return {
      ...item,
      totalLanes: maxLane + 1,
    };
  });
}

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

  // Compute time ruler bounds from shifts and bookings
  let minHour = 8;
  let maxHour = 18;
  for (const staff of staffList) {
    const wh = staff.workingHours[0];
    if (wh?.isWorking) {
      minHour = Math.min(minHour, Math.floor(parseHhMmToMinutes(wh.startTime) / 60));
      maxHour = Math.max(maxHour, Math.ceil(parseHhMmToMinutes(wh.endTime) / 60));
    }
    for (const b of staff.bookings) {
      const s = DateTime.fromJSDate(b.startAt, { zone: business.timezone });
      const e = DateTime.fromJSDate(b.endAt, { zone: business.timezone });
      minHour = Math.min(minHour, s.hour);
      maxHour = Math.max(maxHour, e.minute > 0 ? e.hour + 1 : e.hour);
    }
  }
  if (maxHour <= minHour) maxHour = minHour + 10;

  const totalHours = maxHour - minHour;
  const gridHeightPx = totalHours * HOUR_PX;
  const startMinuteOfDay = minHour * 60;
  const rulerHours = Array.from({ length: totalHours + 1 }, (_, idx) => minHour + idx);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#e2d7cf] pb-5">
        <div className="flex items-center gap-4">
          <span className="font-display text-5xl font-extrabold leading-[0.88] tracking-[-0.04em] text-[#241419] tabular-nums sm:text-6xl">
            {safeDayStart.toFormat("d")}
          </span>
          <div className="border-l border-[#b08a3c] pl-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#5c1a24]">
              Staff Calendar
            </p>
            <h1 className="font-display mt-0.5 text-xl font-bold tracking-tight text-[#241419] sm:text-2xl">
              {safeDayStart.toFormat("EEEE, MMMM yyyy")}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/dashboard/calendar?date=${prevDate}`}
            className="rounded-sm border border-[#e2d7cf] bg-[#ffffff] px-3 py-1.5 text-xs font-medium text-[#241419] transition hover:bg-[#f4efe8]"
          >
            Previous day
          </Link>
          <Link
            href={`/dashboard/calendar?date=${todayStr}`}
            className="rounded-sm border border-[#e2d7cf] bg-[#ffffff] px-3 py-1.5 text-xs font-medium text-[#241419] transition hover:bg-[#f4efe8]"
          >
            Today
          </Link>
          <Link
            href={`/dashboard/calendar?date=${nextDate}`}
            className="rounded-sm border border-[#e2d7cf] bg-[#ffffff] px-3 py-1.5 text-xs font-medium text-[#241419] transition hover:bg-[#f4efe8]"
          >
            Next day
          </Link>
          <form method="GET" action="/dashboard/calendar" className="flex items-center gap-1.5">
            <input
              type="date"
              name="date"
              defaultValue={safeDayStart.toISODate()!}
              className="rounded-sm border border-[#e2d7cf] bg-[#ffffff] px-2.5 py-1.5 font-mono-num text-xs text-[#241419] focus:border-[#5c1a24] focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-sm bg-[#5c1a24] px-3 py-1.5 text-xs font-semibold text-[#fbf9f6] transition hover:bg-[#47131c]"
            >
              Go
            </button>
          </form>
        </div>
      </div>

      {/* Mobile stacked staff columns */}
      <div className="space-y-4 md:hidden">
        {staffList.map((staff) => {
          const wh = staff.workingHours[0];
          const dayOff = staff.daysOff[0];
          const activeBreaks = staff.breaks.filter(
            (b) => b.dayOfWeek === null || b.dayOfWeek === dayOfWeek
          );

          return (
            <section
              key={staff.id}
              className="rounded-sm border border-[#e2d7cf] bg-[#ffffff]"
            >
              <div className="border-b border-[#e2d7cf] px-4 py-3.5">
                <h2 className="font-display text-base font-bold text-[#241419]">
                  {staff.name}
                </h2>
                <p className="text-xs text-[#6f5f63]">{staff.roleTitle}</p>
                <div className="mt-1.5 font-mono-num text-xs">
                  {dayOff ? (
                    <span className="rounded-[2px] border border-[#5c1a24]/30 bg-[#5c1a24]/10 px-2 py-0.5 text-[#5c1a24]">
                      Day off: {dayOff.reason}
                    </span>
                  ) : wh && wh.isWorking ? (
                    <span className="text-[#241419]">
                      Shift: {wh.startTime} - {wh.endTime}
                    </span>
                  ) : (
                    <span className="text-[#6f5f63]">Not scheduled to work</span>
                  )}
                </div>
                {!dayOff && wh?.isWorking && activeBreaks.length > 0 && (
                  <p className="mt-1 font-mono-num text-[11px] text-[#6f5f63]">
                    Break:{" "}
                    {activeBreaks
                      .map((b) => `${b.startTime}-${b.endTime} (${b.label})`)
                      .join(", ")}
                  </p>
                )}
              </div>

              <div className="space-y-2 p-3">
                {staff.bookings.length === 0 ? (
                  <p className="py-4 text-center text-xs text-[#6f5f63]">
                    No bookings on this day.
                  </p>
                ) : (
                  staff.bookings.map((booking) => {
                    const isCancelled = booking.status === "CANCELLED";
                    return (
                      <Link
                        key={booking.id}
                        href={`/dashboard/bookings/${booking.id}`}
                        className={`block rounded-[2px] border-l-[3px] px-3 py-2.5 transition ${
                          isCancelled
                            ? "border border-[#e2d7cf] border-l-[#6f5f63] bg-[#f4efe8] text-[#6f5f63]"
                            : "border-l-[#b08a3c] bg-[#5c1a24] text-[#fbf9f6] hover:bg-[#47131c]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono-num text-xs font-semibold">
                            {formatTimeInZone(booking.startAt, business.timezone)} -{" "}
                            {formatTimeInZone(booking.endAt, business.timezone)}
                          </span>
                          <span className="font-mono-num text-[10px] uppercase tracking-wider opacity-85">
                            {booking.status}
                          </span>
                        </div>
                        <p className="mt-1 text-sm font-semibold">
                          {booking.customerName}
                        </p>
                        <p className="text-xs opacity-80">{booking.service.name}</p>
                      </Link>
                    );
                  })
                )}
              </div>
            </section>
          );
        })}
      </div>

      {/* Desktop staff columns with left time ruler */}
      <div className="hidden overflow-x-auto rounded-sm border border-[#e2d7cf] bg-[#ffffff] md:block">
        <div className="min-w-[720px]">
          <div className="flex border-b border-[#e2d7cf] bg-[#fbf9f6]">
            <div className="w-16 shrink-0 border-r border-[#e2d7cf] px-2 py-3 text-right font-mono-num text-[10px] uppercase tracking-wider text-[#6f5f63]">
              Time
            </div>
            <div
              className="grid flex-1 divide-x divide-[#e2d7cf]"
              style={{
                gridTemplateColumns: `repeat(${Math.max(1, staffList.length)}, minmax(200px, 1fr))`,
              }}
            >
              {staffList.map((staff) => {
                const wh = staff.workingHours[0];
                const dayOff = staff.daysOff[0];
                const activeBreaks = staff.breaks.filter(
                  (b) => b.dayOfWeek === null || b.dayOfWeek === dayOfWeek
                );

                return (
                  <div key={staff.id} className="px-4 py-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <h2 className="font-display text-base font-bold text-[#241419]">
                        {staff.name}
                      </h2>
                      <span className="font-mono-num text-[11px] text-[#6f5f63]">
                        {staff.bookings.length} appt
                      </span>
                    </div>
                    <p className="text-xs text-[#6f5f63]">{staff.roleTitle}</p>
                    <div className="mt-1.5 font-mono-num text-[11px]">
                      {dayOff ? (
                        <span className="rounded-[2px] border border-[#5c1a24]/30 bg-[#5c1a24]/10 px-1.5 py-0.5 text-[#5c1a24]">
                          Day off: {dayOff.reason}
                        </span>
                      ) : wh && wh.isWorking ? (
                        <span className="text-[#241419]">
                          Shift: {wh.startTime} - {wh.endTime}
                        </span>
                      ) : (
                        <span className="text-[#6f5f63]">Off schedule</span>
                      )}
                    </div>
                    {!dayOff && wh?.isWorking && activeBreaks.length > 0 && (
                      <p className="mt-0.5 font-mono-num text-[10px] text-[#6f5f63]">
                        Break:{" "}
                        {activeBreaks
                          .map((b) => `${b.startTime}-${b.endTime}`)
                          .join(", ")}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex">
            <div
              className="relative w-16 shrink-0 border-r border-[#e2d7cf] bg-[#fbf9f6]"
              style={{ height: `${gridHeightPx}px` }}
            >
              {rulerHours.map((hr, idx) => {
                if (idx === rulerHours.length - 1) return null;
                return (
                  <div
                    key={hr}
                    className="absolute right-0 left-0 border-t border-[#e2d7cf] pr-2 pt-1 text-right font-mono-num text-[11px] text-[#6f5f63]"
                    style={{ top: `${idx * HOUR_PX}px`, height: `${HOUR_PX}px` }}
                  >
                    <span
                      className="absolute -right-[1px] top-0 h-[1px] w-1.5 bg-[#b08a3c]"
                      aria-hidden="true"
                    />
                    {String(hr).padStart(2, "0")}:00
                  </div>
                );
              })}
            </div>

            <div
              className="grid flex-1 divide-x divide-[#e2d7cf]"
              style={{
                gridTemplateColumns: `repeat(${Math.max(1, staffList.length)}, minmax(200px, 1fr))`,
              }}
            >
              {staffList.map((staff) => {
                const wh = staff.workingHours[0];
                const dayOff = staff.daysOff[0];
                const activeBreaks = staff.breaks.filter(
                  (b) => b.dayOfWeek === null || b.dayOfWeek === dayOfWeek
                );
                const positioned = layoutBookingsForRuler(
                  staff.bookings,
                  business.timezone
                );

                return (
                  <div
                    key={staff.id}
                    className="relative bg-[#ffffff]"
                    style={{ height: `${gridHeightPx}px` }}
                  >
                    {/* Hourly grid rules */}
                    {rulerHours.map((hr, idx) => {
                      if (idx === rulerHours.length - 1) return null;
                      return (
                        <div
                          key={hr}
                          className="pointer-events-none absolute right-0 left-0 border-t border-[#e2d7cf]"
                          style={{ top: `${idx * HOUR_PX}px`, height: `${HOUR_PX}px` }}
                        >
                          <div className="mt-[33px] border-t border-dashed border-[#e2d7cf]/60" />
                        </div>
                      );
                    })}

                    {/* Shift non-working shading or break bands */}
                    {(!wh || !wh.isWorking || dayOff) && (
                      <div
                        className="pointer-events-none absolute inset-0 bg-[#f4efe8]/55"
                        aria-hidden="true"
                      />
                    )}

                    {!dayOff &&
                      wh?.isWorking &&
                      activeBreaks.map((brk, idx) => {
                        const bStart = parseHhMmToMinutes(brk.startTime);
                        const bEnd = parseHhMmToMinutes(brk.endTime);
                        const top = ((bStart - startMinuteOfDay) / 60) * HOUR_PX;
                        const height = Math.max(16, ((bEnd - bStart) / 60) * HOUR_PX);
                        return (
                          <div
                            key={`${brk.label}-${idx}`}
                            className="pointer-events-none absolute right-1 left-1 border border-dashed border-[#e2d7cf] bg-[#f4efe8]/80 px-2 py-0.5 font-mono-num text-[10px] text-[#6f5f63]"
                            style={{ top: `${top}px`, height: `${height}px` }}
                          >
                            {brk.label}
                          </div>
                        );
                      })}

                    {/* Positioned bookings */}
                    {positioned.map(({ booking, startMin, endMin, lane, totalLanes }) => {
                      const top = ((startMin - startMinuteOfDay) / 60) * HOUR_PX + 1;
                      const height = Math.max(
                        36,
                        ((endMin - startMin) / 60) * HOUR_PX - 2
                      );
                      const widthPct = 100 / totalLanes;
                      const leftPct = lane * widthPct;
                      const isCancelled = booking.status === "CANCELLED";

                      return (
                        <Link
                          key={booking.id}
                          href={`/dashboard/bookings/${booking.id}`}
                          style={{
                            top: `${top}px`,
                            height: `${height}px`,
                            left: `calc(${leftPct}% + 4px)`,
                            width: `calc(${widthPct}% - 8px)`,
                          }}
                          className={`absolute z-10 overflow-hidden rounded-[2px] border-l-[3px] px-2.5 py-1.5 transition ${
                            isCancelled
                              ? "border border-[#e2d7cf] border-l-[#6f5f63] bg-[#f4efe8] text-[#6f5f63] hover:bg-[#e2d7cf]/40"
                              : "border-l-[#b08a3c] bg-[#5c1a24] text-[#fbf9f6] hover:bg-[#47131c]"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-mono-num truncate text-[11px] font-semibold">
                              {formatTimeInZone(booking.startAt, business.timezone)}
                            </span>
                            {height >= 44 && (
                              <span
                                className={`shrink-0 rounded-[2px] px-1 py-0.5 text-[9px] font-semibold uppercase tracking-wider ${
                                  isCancelled
                                    ? "bg-[#e2d7cf] text-[#6f5f63]"
                                    : "bg-[#47131c] text-[#f4efe8]"
                                }`}
                              >
                                {booking.status === "CONFIRMED"
                                  ? "OK"
                                  : booking.status}
                              </span>
                            )}
                          </div>
                          <p className="truncate text-xs font-semibold">
                            {booking.customerName}
                          </p>
                          {height >= 54 && (
                            <p className="truncate text-[11px] opacity-80">
                              {booking.service.name}
                            </p>
                          )}
                        </Link>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Quick legend */}
      <div className="flex flex-wrap items-center gap-4 text-xs text-[#6f5f63]">
        <span className="inline-flex items-center gap-2">
          <span className="h-3 w-3 rounded-[2px] border-l-[3px] border-l-[#b08a3c] bg-[#5c1a24]" />
          Active booking block
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-3 w-3 rounded-[2px] border border-[#e2d7cf] border-l-[3px] border-l-[#6f5f63] bg-[#f4efe8]" />
          Cancelled
        </span>
        <span className="inline-flex items-center gap-1.5 font-mono-num">
          <BookingStatusBadge status="CONFIRMED" />
          <span className="text-[11px]">Click any booking block for details</span>
        </span>
      </div>
    </div>
  );
}
