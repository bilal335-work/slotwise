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

  const [todayBookings, allBookings, pendingReminders, sentReminders] = await Promise.all([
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

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#a84225]">
            Today View
          </p>
          <h1 className="font-display mt-1 text-3xl font-semibold">
            {todayStart.toFormat("EEEE, MMMM d, yyyy")}
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/calendar"
            className="rounded-md border border-[#ddd5c7] bg-[#fffdf9] px-3.5 py-2 text-xs font-medium transition hover:bg-[#f2ece1]"
          >
            Open staff calendar
          </Link>
          <Link
            href={`/b/${business.slug}`}
            className="rounded-md bg-[#a84225] px-3.5 py-2 text-xs font-semibold text-[#fffdf9] transition hover:bg-[#8c351d]"
          >
            Book walk-in / test slot
          </Link>
        </div>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg border border-[#ddd5c7] bg-[#fffdf9] p-5">
          <p className="text-xs uppercase tracking-wider text-[#57534e]">
            Today&apos;s bookings
          </p>
          <p className="font-mono-num mt-2 text-3xl font-semibold">
            {todayBookings.length}
          </p>
          <p className="mt-1 text-xs text-[#57534e]">
            {todayBookings.filter((b) => b.status === "CONFIRMED").length} confirmed
          </p>
        </div>

        <div className="rounded-lg border border-[#ddd5c7] bg-[#fffdf9] p-5">
          <p className="text-xs uppercase tracking-wider text-[#57534e]">
            Upcoming confirmed
          </p>
          <p className="font-mono-num mt-2 text-3xl font-semibold">
            {upcomingConfirmedCount}
          </p>
          <p className="mt-1 text-xs text-[#57534e]">Across all stored bookings</p>
        </div>

        <div className="rounded-lg border border-[#ddd5c7] bg-[#fffdf9] p-5">
          <p className="text-xs uppercase tracking-wider text-[#57534e]">
            Deposits held
          </p>
          <p className="font-mono-num mt-2 text-3xl font-semibold text-[#214e3e]">
            {formatMoney(depositsHeldCents, business.currency)}
          </p>
          <p className="mt-1 text-xs text-[#57534e]">
            Plus {formatMoney(depositsForfeitedCents, business.currency)} late-cancel kept
          </p>
        </div>

        <div className="rounded-lg border border-[#ddd5c7] bg-[#fffdf9] p-5">
          <p className="text-xs uppercase tracking-wider text-[#57534e]">
            No-shows recorded
          </p>
          <p className="font-mono-num mt-2 text-3xl font-semibold">{noShowCount}</p>
          <p className="mt-1 text-xs text-[#57534e]">
            From {allBookings.length} total stored bookings
          </p>
        </div>
      </section>

      <section className="rounded-lg border border-[#ddd5c7] bg-[#fffdf9]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ddd5c7] px-6 py-4">
          <h2 className="font-display text-xl font-semibold">Today&apos;s schedule</h2>
          <span className="font-mono-num text-xs text-[#57534e]">
            {business.timezone}
          </span>
        </div>

        {todayBookings.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#57534e]">
            No appointments scheduled for today yet.
          </div>
        ) : (
          <div className="divide-y divide-[#eee7db]">
            {todayBookings.map((booking) => (
              <div
                key={booking.id}
                className="flex flex-wrap items-center justify-between gap-4 px-6 py-4"
              >
                <div className="flex flex-wrap items-start gap-6">
                  <div className="w-28 shrink-0">
                    <p className="font-mono-num text-sm font-semibold">
                      {formatTimeInZone(booking.startAt, business.timezone)}
                    </p>
                    <p className="text-xs text-[#57534e]">
                      {formatDuration(booking.service.durationMinutes)}
                    </p>
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/dashboard/bookings/${booking.id}`}
                        className="font-semibold hover:underline"
                      >
                        {booking.customerName}
                      </Link>
                      <BookingStatusBadge status={booking.status} />
                      <DepositStatusBadge status={booking.depositStatus} />
                    </div>
                    <p className="mt-1 text-sm text-[#57534e]">
                      {booking.service.name} with{" "}
                      <span className="font-medium text-[#1c1917]">
                        {booking.staff.name}
                      </span>{" "}
                      · {formatMoney(booking.depositCents, business.currency)} deposit
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <BookingActionsClient
                    bookingId={booking.id}
                    currentStatus={booking.status}
                    compact
                  />
                  <Link
                    href={`/dashboard/bookings/${booking.id}`}
                    className="rounded border border-[#ddd5c7] px-2.5 py-1 text-xs font-medium text-[#1c1917] transition hover:bg-[#f2ece1]"
                  >
                    Details
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[#ddd5c7] bg-[#f2ece1] px-6 py-4">
        <div className="text-sm">
          <p className="font-semibold">Email reminder queue (Stub worker)</p>
          <p className="text-xs text-[#57534e]">
            {sentReminders} sent · {pendingReminders} pending in SQLite. Run the worker
            here or via <code className="font-mono-num">npm run reminders:run</code>.
          </p>
        </div>
        <ReminderRunnerButton />
      </section>
    </div>
  );
}
