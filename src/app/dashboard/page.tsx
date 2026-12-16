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
    if (count === 0) return "border-line bg-paper text-ink-2";
    if (count === 1) return "border-teal/20 bg-teal/10 text-ink";
    if (count <= 3) return "border-teal/35 bg-teal/25 text-ink";
    if (count <= 5) return "border-teal/60 bg-teal/60 text-on-teal";
    return "border-teal bg-teal text-on-teal";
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
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <div className="flex items-center gap-4 sm:gap-5">
          <span className="font-display text-[68px] leading-[0.86] tracking-[-0.04em] text-ink tabular-nums sm:text-[84px]">
            {todayStart.toFormat("d")}
          </span>
          <div className="border-l border-accent pl-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-accent">
              Today Ledger
            </p>
            <h1 className="font-display mt-0.5 text-xl font-bold tracking-tight text-ink sm:text-2xl">
              {todayStart.toFormat("EEEE")}
            </h1>
            <p className="font-mono-num text-xs text-ink-2">
              {todayStart.toFormat("MMMM yyyy")} · {business.timezone}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/dashboard/calendar"
            className="rounded-[3px] border border-line bg-surface px-3.5 py-2 text-xs font-medium text-ink transition hover:bg-surface-2"
          >
            Open staff calendar
          </Link>
          <Link
            href={`/b/${business.slug}`}
            className="rounded-[3px] bg-accent px-3.5 py-2 text-xs font-semibold text-on-teal transition hover:bg-accent-hover"
          >
            Book walk-in / test slot
          </Link>
        </div>
      </div>

      <section className="grid grid-cols-2 rounded-[3px] border border-line bg-surface lg:grid-cols-12">
        <div className="border-b border-line bg-surface-2/45 p-5 col-span-2 lg:col-span-5 lg:border-b-0 lg:border-r">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-2">
            Deposits held
          </p>
          <p className="font-mono-num mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            {formatMoney(depositsHeldCents, business.currency)}
          </p>
          <p className="mt-1 font-mono-num text-xs text-ink-2">
            Plus {formatMoney(depositsForfeitedCents, business.currency)} late-cancel kept
          </p>
        </div>

        <div className="border-b border-line p-5 sm:border-r lg:col-span-3 lg:border-b-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-2">
            Today&apos;s bookings
          </p>
          <p className="font-mono-num mt-2 text-2xl font-semibold text-ink sm:text-3xl">
            {todayBookings.length}
          </p>
          <p className="mt-1 font-mono-num text-xs text-ink-2">
            {todayBookings.filter((b) => b.status === "CONFIRMED").length} confirmed
          </p>
        </div>

        <div className="border-b border-line p-5 sm:border-b-0 sm:border-r lg:col-span-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-2">
            Upcoming
          </p>
          <p className="font-mono-num mt-2 text-2xl font-semibold text-ink">
            {upcomingConfirmedCount}
          </p>
          <p className="mt-1 text-xs text-ink-2">Confirmed</p>
        </div>

        <div className="p-5 lg:col-span-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-2">
            No-shows
          </p>
          <p className="font-mono-num mt-2 text-2xl font-semibold text-accent">
            {noShowCount}
          </p>
          <p className="mt-1 font-mono-num text-xs text-ink-2">
            of {allBookings.length} stored
          </p>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-[3px] border border-line bg-surface p-5 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
            <h2 className="text-sm font-bold font-bold uppercase tracking-[0.12em] text-ink">
              14-day booking heatmap
            </h2>
            <span className="font-mono-num text-[11px] text-ink-2">
              Count per day from stored bookings
            </span>
          </div>

          <div className="mt-4 grid grid-cols-7 gap-1.5 sm:grid-cols-[repeat(14,minmax(0,1fr))]">
            {heatmapDays.map((day) => (
              <div
                key={day.iso}
                title={`${day.label}: ${day.count} booking${day.count === 1 ? "" : "s"}`}
                className={`flex flex-col items-center justify-between rounded-[3px] border px-1 py-2 text-center ${getHeatClass(
                  day.count
                )} ${day.isToday ? "ring-2 ring-inset ring-accent" : ""}`}
              >
                <span className="text-[10px] font-semibold uppercase tracking-wider opacity-80">
                  {day.initial}
                </span>
                <span className="font-mono-num mt-1 text-sm font-semibold leading-none">
                  {day.dayNum}
                </span>
                <span className="font-mono-num mt-1.5 text-[10px] opacity-75">
                  {day.count}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-[3px] border border-line bg-surface p-5 lg:col-span-4">
          <div className="flex items-center justify-between border-b border-line pb-3">
            <h2 className="text-sm font-bold font-bold uppercase tracking-[0.12em] text-ink">
              Staff workload today
            </h2>
            <span className="font-mono-num text-[11px] text-ink-2">
              {todayBookings.length} total
            </span>
          </div>

          {staffWorkload.length === 0 ? (
            <div className="mt-4 space-y-2 text-xs text-ink-2">
              <p>No active staff members yet.</p>
              <Link
                href="/dashboard/staff"
                className="inline-block font-medium text-accent underline hover:text-teal"
              >
                Add staff members
              </Link>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {staffWorkload.map((member) => {
                const widthPct = Math.round((member.count / maxStaffCount) * 100);
                const isLead = member.count > 0 && member.count === maxStaffCount;
                return (
                  <div key={member.id}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-ink">{member.name}</span>
                      <span className="font-mono-num font-semibold text-ink">
                        {member.count}
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-[3px] border border-line bg-surface-2">
                      <div
                        className={`h-full ${isLead ? "bg-accent" : "bg-teal-mid"}`}
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <section className="rounded-[3px] border border-line bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-4 sm:px-6">
          <h2 className="text-xl font-bold font-bold tracking-tight text-ink">
            Today&apos;s schedule
          </h2>
          <span className="font-mono-num text-xs text-ink-2">
            {business.timezone}
          </span>
        </div>

        {todayBookings.length === 0 ? (
          <div className="space-y-3 p-8 text-center text-sm text-ink-2">
            <p>No appointments scheduled for today yet.</p>
            <div className="flex flex-wrap items-center justify-center gap-3 text-xs">
              <Link
                href="/dashboard/calendar"
                className="rounded-[3px] border border-line bg-surface px-3 py-1.5 font-medium text-ink transition hover:bg-surface-2"
              >
                View calendar
              </Link>
              <Link
                href={`/b/${business.slug}`}
                className="rounded-[3px] bg-accent px-3 py-1.5 font-semibold text-on-teal transition hover:bg-accent-hover"
              >
                Open booking page
              </Link>
            </div>
          </div>
        ) : (
          <div className="divide-y divide-line">
            {todayBookings.map((booking) => (
              <div key={booking.id} className="flex items-stretch">
                <div className="relative w-24 shrink-0 border-r border-line bg-paper px-3 py-4 sm:w-32 sm:px-4">
                  <span
                    className="absolute -right-[1px] top-6 h-[1px] w-2 bg-accent"
                    aria-hidden="true"
                  />
                  <p className="font-mono-num text-xs font-semibold text-ink sm:text-sm">
                    {formatTimeInZone(booking.startAt, business.timezone)}
                  </p>
                  <p className="font-mono-num mt-0.5 text-[11px] text-ink-2">
                    {formatDuration(booking.service.durationMinutes)}
                  </p>
                </div>

                <div className="flex flex-1 flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/dashboard/bookings/${booking.id}`}
                        className="font-semibold text-ink hover:text-accent hover:underline"
                      >
                        {booking.customerName}
                      </Link>
                      <BookingStatusBadge status={booking.status} />
                      <DepositStatusBadge status={booking.depositStatus} />
                    </div>
                    <p className="mt-1 text-sm text-ink-2">
                      {booking.service.name} with{" "}
                      <span className="font-medium text-ink">
                        {booking.staff.name}
                      </span>{" "}
                      ·{" "}
                      <span className="font-mono-num">
                        {formatMoney(booking.depositCents, business.currency)}
                      </span>{" "}
                      deposit
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <BookingActionsClient
                      bookingId={booking.id}
                      currentStatus={booking.status}
                      compact
                    />
                    <Link
                      href={`/dashboard/bookings/${booking.id}`}
                      className="rounded-[3px] border border-line bg-surface px-2.5 py-1 text-xs font-medium text-ink transition hover:bg-surface-2"
                    >
                      Details
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="flex flex-wrap items-center justify-between gap-4 rounded-[3px] border border-teal bg-teal px-6 py-4 text-on-teal">
        <div className="text-sm">
          <p className="font-semibold text-on-teal">
            Email reminder queue (Stub worker)
          </p>
          <p className="mt-0.5 text-xs text-on-teal/75">
            <span className="font-mono-num">{sentReminders}</span> sent ·{" "}
            <span className="font-mono-num">{pendingReminders}</span> pending in SQLite.
            Run the worker here or via{" "}
            <code className="font-mono-num text-on-teal">npm run reminders:run</code>.
          </p>
        </div>
        <ReminderRunnerButton variant="dark" />
      </section>
    </div>
  );
}
