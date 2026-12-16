import Link from "next/link";
import { DateTime } from "luxon";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { formatDuration, formatMoney, formatTimeInZone } from "@/lib/format";
import { BookingStatusBadge, DepositStatusBadge } from "@/components/StatusBadge";
import { BookingActionsClient } from "@/components/BookingActionsClient";
import { ReminderRunnerButton } from "@/components/ReminderRunnerButton";

export const dynamic = "force-dynamic";

export default async function DashboardTodayPage() {
  const user = await getSessionUser();
  if (!user?.business) redirect("/login");
  const business = user.business;

  const now = new Date();
  const todayStart = DateTime.fromJSDate(now, { zone: business.timezone }).startOf("day");
  const todayEnd = todayStart.plus({ days: 1 });

  const [todayBookings, allBookings, activeStaff, pendingReminders, sentReminders] =
    await Promise.all([
      prisma.booking.findMany({
        where: {
          businessId: business.id,
          startAt: {
            gte: todayStart.toJSDate(),
            lt: todayEnd.toJSDate(),
          },
        },
        include: { service: true, staff: true },
        orderBy: { startAt: "asc" },
      }),
      prisma.booking.findMany({
        where: { businessId: business.id },
        select: {
          status: true,
          depositCents: true,
          depositStatus: true,
          startAt: true,
        },
      }),
      prisma.staffMember.findMany({
        where: { businessId: business.id, isActive: true },
        select: { id: true, name: true },
        orderBy: { createdAt: "asc" },
      }),
      prisma.reminder.count({
        where: {
          booking: { businessId: business.id },
          status: "PENDING",
        },
      }),
      prisma.reminder.count({
        where: {
          booking: { businessId: business.id },
          status: "SENT",
        },
      }),
    ]);

  const depositsHeldCents = allBookings
    .filter((b) => b.depositStatus === "HELD_DEMO" || b.depositStatus === "HELD_STRIPE")
    .reduce((sum, b) => sum + b.depositCents, 0);

  const depositsForfeitedCents = allBookings
    .filter(
      (b) => b.depositStatus === "FORFEITED_DEMO" || b.depositStatus === "FORFEITED_STRIPE"
    )
    .reduce((sum, b) => sum + b.depositCents, 0);

  const upcomingConfirmedCount = allBookings.filter(
    (b) => b.status === "CONFIRMED" && b.startAt >= now
  ).length;

  const noShowCount = allBookings.filter((b) => b.status === "NO_SHOW").length;

  // 14-day booking heatmap counts starting today
  const countsByIso = new Map<string, number>();
  for (const b of allBookings) {
    const iso = DateTime.fromJSDate(b.startAt, { zone: business.timezone }).toISODate();
    if (iso) {
      countsByIso.set(iso, (countsByIso.get(iso) ?? 0) + 1);
    }
  }

  const heatmapDays = Array.from({ length: 14 }, (_, idx) => {
    const dt = todayStart.plus({ days: idx });
    const iso = dt.toISODate()!;
    const count = countsByIso.get(iso) ?? 0;
    return {
      iso,
      initial: dt.toFormat("ccccc"),
      dayNum: dt.toFormat("d"),
      label: dt.toFormat("EEE, MMM d"),
      count,
      isToday: idx === 0,
    };
  });

  function getHeatClass(count: number): string {
    if (count === 0) return "bg-surface text-ink-2";
    if (count === 1) return "bg-teal/10 text-ink";
    if (count <= 3) return "bg-teal/20 text-ink";
    if (count <= 5) return "bg-teal/35 text-ink";
    return "bg-teal text-on-teal";
  }

  // Staff workload bars from today's bookings
  const staffMap = new Map<string, { id: string; name: string; count: number }>();
  for (const s of activeStaff) {
    staffMap.set(s.id, { id: s.id, name: s.name, count: 0 });
  }
  for (const b of todayBookings) {
    const existing = staffMap.get(b.staff.id);
    if (existing) {
      existing.count += 1;
    } else {
      staffMap.set(b.staff.id, { id: b.staff.id, name: b.staff.name, count: 1 });
    }
  }
  const staffWorkload = Array.from(staffMap.values());
  const maxStaffCount = Math.max(1, ...staffWorkload.map((s) => s.count));

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Today</h1>
          <p className="mt-1 text-sm text-ink-2">
            {todayStart.toFormat("EEEE d MMMM yyyy")} · {business.timezone}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/dashboard/calendar"
            className="rounded-lg border border-line bg-surface px-3.5 py-2 text-sm font-medium transition hover:bg-surface-2"
          >
            Staff calendar
          </Link>
          <Link
            href={`/b/${business.slug}`}
            className="rounded-lg bg-teal px-3.5 py-2 text-sm font-semibold text-on-teal transition hover:bg-teal-mid"
          >
            Book a walk-in
          </Link>
        </div>
      </div>

      <p className="border-y border-line py-4 text-sm leading-relaxed text-ink-2">
        <span className="font-mono-num font-medium text-ink">{todayBookings.length}</span>{" "}
        bookings today,{" "}
        <span className="font-mono-num font-medium text-ink">
          {todayBookings.filter((b) => b.status === "CONFIRMED").length}
        </span>{" "}
        confirmed ·{" "}
        <span className="font-mono-num font-medium text-ink">
          {formatMoney(depositsHeldCents, business.currency)}
        </span>{" "}
        in deposits held,{" "}
        <span className="font-mono-num">
          {formatMoney(depositsForfeitedCents, business.currency)}
        </span>{" "}
        kept from late cancellations ·{" "}
        <span className="font-mono-num font-medium text-ink">{upcomingConfirmedCount}</span>{" "}
        upcoming confirmed ·{" "}
        <span className="font-mono-num font-medium text-ink">{noShowCount}</span>{" "}
        no-shows of {allBookings.length} stored bookings
      </p>

      <section className="grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-base font-semibold">Next 14 days</h2>
            <p className="text-[13px] text-ink-2">Bookings per day</p>
          </div>
          <div className="mt-4 grid grid-cols-7 gap-1.5 sm:grid-cols-[repeat(14,minmax(0,1fr))]">
            {heatmapDays.map((day) => (
              <div
                key={day.iso}
                title={`${day.label}: ${day.count} booking${day.count === 1 ? "" : "s"}`}
                className={`flex flex-col items-center rounded-lg px-1 py-2.5 text-center ${getHeatClass(day.count)}`}
              >
                <span className="text-[13px] opacity-75">{day.initial}</span>
                <span className="font-mono-num mt-1 text-sm font-medium leading-none">
                  {day.dayNum}
                </span>
                <span className="font-mono-num mt-1.5 text-[13px] opacity-75">
                  {day.count}
                </span>
                <span
                  className={`mt-1.5 h-1.5 w-1.5 rounded-full ${day.isToday ? "bg-accent" : "bg-transparent"}`}
                  aria-hidden="true"
                />
              </div>
            ))}
          </div>
          <p className="mt-3 text-[13px] text-ink-2">The dot marks today.</p>
        </div>

        <div className="lg:col-span-4">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-base font-semibold">Staff today</h2>
            <p className="text-[13px] text-ink-2">{todayBookings.length} total</p>
          </div>
          {staffWorkload.length === 0 ? (
            <div className="mt-4 space-y-2 text-sm text-ink-2">
              <p>No active staff members yet.</p>
              <Link href="/dashboard/staff" className="font-medium text-ink underline underline-offset-4">
                Add staff members
              </Link>
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              {staffWorkload.map((member) => {
                const widthPct = Math.round((member.count / maxStaffCount) * 100);
                return (
                  <div key={member.id}>
                    <div className="flex items-baseline justify-between text-sm">
                      <span className="font-medium">{member.name}</span>
                      <span className="font-mono-num text-ink-2">{member.count}</span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-surface-2">
                      <div className="h-full bg-teal-mid" style={{ width: `${widthPct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <section>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-xl font-semibold tracking-tight">Today&apos;s schedule</h2>
          <p className="text-[13px] text-ink-2">{business.timezone}</p>
        </div>

        {todayBookings.length === 0 ? (
          <div className="mt-4 border-t border-line py-8 text-sm text-ink-2">
            <p>No appointments scheduled for today yet.</p>
            <p className="mt-3 flex flex-wrap gap-4">
              <Link href="/dashboard/calendar" className="font-medium text-ink underline underline-offset-4">
                View calendar
              </Link>
              <Link href={`/b/${business.slug}`} className="font-medium text-ink underline underline-offset-4">
                Open booking page
              </Link>
            </p>
          </div>
        ) : (
          <div className="mt-2 divide-y divide-line border-t border-line">
            {todayBookings.map((booking) => (
              <div key={booking.id} className="flex flex-wrap gap-x-6 gap-y-3 py-4 sm:flex-nowrap">
                <div className="w-24 shrink-0">
                  <p className="font-mono-num text-sm font-medium">
                    {formatTimeInZone(booking.startAt, business.timezone)}
                  </p>
                  <p className="mt-0.5 text-[13px] text-ink-2">
                    {formatDuration(booking.service.durationMinutes)}
                  </p>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <Link
                      href={`/dashboard/bookings/${booking.id}`}
                      className="font-semibold hover:underline hover:underline-offset-4"
                    >
                      {booking.customerName}
                    </Link>
                    <BookingStatusBadge status={booking.status} />
                    <DepositStatusBadge status={booking.depositStatus} />
                  </div>
                  <p className="mt-1 text-sm text-ink-2">
                    {booking.service.name} with {booking.staff.name} ·{" "}
                    <span className="font-mono-num">
                      {formatMoney(booking.depositCents, business.currency)}
                    </span>{" "}
                    deposit
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <BookingActionsClient bookingId={booking.id} currentStatus={booking.status} compact />
                  <Link
                    href={`/dashboard/bookings/${booking.id}`}
                    className="rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[13px] font-medium transition hover:bg-surface-2"
                  >
                    Details
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
        <div className="text-sm">
          <p className="font-medium">Reminder queue</p>
          <p className="mt-0.5 text-[13px] text-ink-2">
            <span className="font-mono-num">{sentReminders}</span> sent ·{" "}
            <span className="font-mono-num">{pendingReminders}</span> pending. Run the
            local worker here or with{" "}
            <code className="font-mono-num">npm run reminders:run</code>.
          </p>
        </div>
        <ReminderRunnerButton />
      </section>
    </div>
  );
}
