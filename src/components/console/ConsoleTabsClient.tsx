"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { DateTime } from "luxon";
import {
  Activity,
  ArrowUpRight,
  Calendar,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  Clock,
  Plus,
  Scissors,
  Users,
  Wallet,
} from "lucide-react";
import type {
  ConsoleBookingSnapshot,
  ConsoleSnapshot,
} from "@/lib/console-snapshot";
import {
  formatDateInZone,
  formatDuration,
  formatMoney,
  formatTimeInZone,
} from "@/lib/format";
import { BookingStatusBadge, DepositStatusBadge } from "@/components/StatusBadge";
import { BookingActionsClient } from "@/components/BookingActionsClient";
import { ReminderRunnerButton } from "@/components/ReminderRunnerButton";
import { BookingStatusTabs } from "@/components/BookingStatusTabs";
import {
  BookingOpenLink,
  BookingsScrollRestore,
} from "@/components/BookingsScrollManager";
import { ServicesManagerClient } from "@/components/ServicesManagerClient";
import { StaffManagerClient } from "@/components/StaffManagerClient";
import { SettingsManagerClient } from "@/components/SettingsManagerClient";

export type ConsoleTabId =
  | "overview"
  | "calendar"
  | "bookings"
  | "services"
  | "staff"
  | "settings";

const HOUR_PX = 68;

const STATUS_TABS = [
  { key: "ALL", label: "All" },
  { key: "CONFIRMED", label: "Confirmed" },
  { key: "COMPLETED", label: "Completed" },
  { key: "NO_SHOW", label: "No-show" },
  { key: "CANCELLED", label: "Cancelled" },
];

function parseHhMmToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

interface PositionedBooking {
  booking: ConsoleBookingSnapshot;
  startMin: number;
  endMin: number;
  lane: number;
  totalLanes: number;
}

function layoutBookingsForRuler(
  bookings: ConsoleBookingSnapshot[],
  timezone: string
): PositionedBooking[] {
  const items = bookings.map((booking) => {
    const s = DateTime.fromISO(booking.startAtIso, { zone: timezone });
    const e = DateTime.fromISO(booking.endAtIso, { zone: timezone });
    const startMin = s.hour * 60 + s.minute;
    const rawEndMin = e.hour * 60 + e.minute;
    const endMin = Math.max(startMin + 25, rawEndMin);
    return { booking, startMin, endMin };
  });

  const activeEndByLane: number[] = [];
  const temp: Array<{
    booking: ConsoleBookingSnapshot;
    startMin: number;
    endMin: number;
    lane: number;
  }> = [];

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

function OverviewTabView({
  snapshot,
  onNavigateTab,
}: {
  snapshot: ConsoleSnapshot;
  onNavigateTab: (href: string) => void;
}) {
  const { business, services, staff, bookings, pendingReminders, sentReminders } =
    snapshot;

  const todayStart = useMemo(
    () =>
      DateTime.fromISO(snapshot.todayIso, { zone: business.timezone }).startOf(
        "day"
      ),
    [snapshot.todayIso, business.timezone]
  );
  const todayEndMs = todayStart.plus({ days: 1 }).toMillis();
  const todayStartMs = todayStart.toMillis();

  const todayBookings = useMemo(() => {
    return bookings
      .filter((b) => {
        const ms = Date.parse(b.startAtIso);
        return ms >= todayStartMs && ms < todayEndMs;
      })
      .sort((a, b) => Date.parse(a.startAtIso) - Date.parse(b.startAtIso));
  }, [bookings, todayStartMs, todayEndMs]);

  const activeServices = useMemo(
    () => services.filter((s) => s.isActive),
    [services]
  );
  const activeStaff = useMemo(() => staff.filter((m) => m.isActive), [staff]);

  const nowMs = Date.now();
  const depositsHeldCents = bookings
    .filter((b) => b.depositStatus.startsWith("HELD"))
    .reduce((sum, b) => sum + b.depositCents, 0);
  const depositsForfeitedCents = bookings
    .filter((b) => b.depositStatus.startsWith("FORFEITED"))
    .reduce((sum, b) => sum + b.depositCents, 0);
  const bookedRevenueCents = bookings
    .filter((b) => b.status === "CONFIRMED" || b.status === "COMPLETED")
    .reduce((sum, b) => sum + b.priceCents, 0);
  const completedCount = bookings.filter((b) => b.status === "COMPLETED").length;
  const noShowCount = bookings.filter((b) => b.status === "NO_SHOW").length;
  const confirmedUpcoming = bookings.filter(
    (b) => b.status === "CONFIRMED" && Date.parse(b.startAtIso) >= nowMs
  ).length;
  const todayConfirmedCount = todayBookings.filter(
    (b) => b.status === "CONFIRMED"
  ).length;
  const attendancePool = bookings.filter(
    (b) =>
      b.status === "COMPLETED" ||
      b.status === "CONFIRMED" ||
      b.status === "NO_SHOW"
  ).length;
  const attendancePct =
    attendancePool > 0
      ? Math.round(((attendancePool - noShowCount) / attendancePool) * 100)
      : 100;

  const totalReminders = pendingReminders + sentReminders;
  const reminderPct =
    totalReminders > 0 ? Math.round((sentReminders / totalReminders) * 100) : 100;

  const barDays = useMemo(() => {
    return Array.from({ length: 8 }, (_, idx) => {
      const dayDt = todayStart.plus({ days: idx - 2 });
      const dayIso = dayDt.toISODate()!;
      let confirmed = 0;
      let other = 0;
      for (const b of bookings) {
        const bIso = DateTime.fromISO(b.startAtIso, {
          zone: business.timezone,
        }).toISODate();
        if (bIso !== dayIso) continue;
        if (b.status === "CONFIRMED") confirmed += 1;
        else if (b.status !== "CANCELLED") other += 1;
      }
      return {
        key: dayIso,
        label: idx === 2 ? "Today" : dayDt.toFormat("ccc"),
        isToday: idx === 2,
        confirmed,
        other,
        total: confirmed + other,
      };
    });
  }, [todayStart, bookings, business.timezone]);

  const maxBar = Math.max(2, ...barDays.map((d) => d.total));

  const staffCards = useMemo(() => {
    const map = new Map<
      string,
      { id: string; name: string; roleTitle: string; count: number }
    >();
    for (const m of activeStaff) {
      map.set(m.id, {
        id: m.id,
        name: m.name,
        roleTitle: m.roleTitle,
        count: 0,
      });
    }
    for (const b of todayBookings) {
      if (b.status === "CANCELLED") continue;
      const existing = map.get(b.staffId);
      if (existing) existing.count += 1;
    }
    return Array.from(map.values());
  }, [activeStaff, todayBookings]);

  return (
    <div className="space-y-4">
      {/* Row 1: Finexy 3-Column Bento Grid */}
      <section
        aria-label="Shop summary"
        className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
      >
        {/* Col 1: Deposits Held + Quick Actions + Active Services Mini-Cards */}
        <div className="sw-card flex flex-col justify-between p-4 sm:p-[18px]">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[14px] font-medium text-[#5c5969]">
                Deposits Held
              </span>
              <span className="inline-flex h-8 items-center rounded-full px-3 font-mono-num text-[12px] font-medium text-[#16141f] ring-1 ring-inset ring-[#e8e5ec]">
                {business.currency}
              </span>
            </div>

            <div className="mt-2.5 flex items-baseline gap-2.5">
              <p className="font-mono-num text-[30px] font-medium leading-none tracking-[-0.03em] text-[#16141f]">
                {formatMoney(depositsHeldCents, business.currency)}
              </p>
            </div>

            <div className="mt-2.5 flex items-center gap-2 text-[12.5px]">
              <span className="inline-flex h-[22px] items-center rounded-full bg-[#ecfdf5] px-2 font-mono-num text-[11.5px] font-semibold text-[#209e54]">
                {todayConfirmedCount} today
              </span>
              <span className="text-[#5c5969]">
                {formatMoney(depositsForfeitedCents, business.currency)} kept late
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <Link
                href={`/b/${business.slug}`}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-[#3a1b2d] text-[14px] font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] transition-all duration-300 ease-out hover:bg-[#4e253d]"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Book slot
              </Link>
              <button
                type="button"
                onClick={() => onNavigateTab("/dashboard/calendar")}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-[#f5f3f7] text-[14px] font-medium text-[#16141f] transition-all duration-300 ease-out hover:bg-[#ece7f0]"
              >
                <Calendar className="h-4 w-4" aria-hidden="true" />
                Calendar
              </button>
            </div>
          </div>

          <div className="sw-inset mt-4 p-2.5">
            <div className="mb-2 flex items-center justify-between px-1 text-[12px]">
              <span className="font-medium text-[#16141f]">
                Services{" "}
                <span className="text-[#8f8c9c]">| {activeServices.length} live</span>
              </span>
              <button
                type="button"
                onClick={() => onNavigateTab("/dashboard/services")}
                className="font-medium text-[#ad4278] hover:underline"
              >
                Manage
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {activeServices.slice(0, 3).map((svc) => (
                <button
                  key={svc.id}
                  type="button"
                  onClick={() => onNavigateTab("/dashboard/services")}
                  className="rounded-[14px] bg-white p-2.5 text-left transition-all duration-300 ease-out hover:-translate-y-0.5 hover:shadow-[0_8px_18px_-12px_rgba(58,27,45,0.22)]"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#faf0f4] text-[#ad4278]">
                      <Scissors className="h-3 w-3" aria-hidden="true" />
                    </span>
                    <span className="font-mono-num text-[10.5px] text-[#8f8c9c]">
                      {svc.durationMinutes}m
                    </span>
                  </div>
                  <p className="mt-2 truncate font-mono-num text-[13.5px] font-semibold text-[#16141f]">
                    {formatMoney(svc.priceCents, business.currency)}
                  </p>
                  <p className="truncate text-[10.5px] text-[#5c5969]">{svc.name}</p>
                  <p className="mt-1.5 text-[10.5px] font-medium text-[#209e54]">
                    {formatMoney(svc.depositCents, business.currency)} dep
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Col 2: 2x2 KPI Bento Card with Featured Rose-Plum Tile */}
        <div className="sw-card grid grid-cols-2 gap-2.5 p-2.5">
          <div className="relative flex min-h-[156px] flex-col justify-between overflow-hidden rounded-[18px] bg-gradient-to-br from-[#c7528c] via-[#ad4278] to-[#5a2243] p-4 text-white shadow-[0_14px_30px_-12px_rgba(173,66,120,0.52)] transition-all duration-300 ease-out hover:-translate-y-0.5">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-white/15 blur-xl"
            />
            <div className="relative flex items-center justify-between gap-2">
              <span className="text-[13.5px] font-medium text-white/90">
                Booked Value
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/18 text-white">
                <Wallet className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <div className="relative">
              <p className="font-mono-num text-[28px] font-medium leading-none tracking-[-0.03em]">
                {formatMoney(bookedRevenueCents, business.currency)}
              </p>
              <div className="mt-2.5 flex items-center gap-2 text-[11.5px]">
                <span className="inline-flex h-[22px] items-center rounded-full bg-white/20 px-2 font-mono-num font-semibold text-white">
                  {completedCount} done
                </span>
                <span className="text-white/80">Stored</span>
              </div>
            </div>
          </div>

          <div className="flex min-h-[156px] flex-col justify-between rounded-[18px] bg-[#f5f3f7] p-4 transition-all duration-300 ease-out hover:-translate-y-0.5 hover:bg-[#efebf3]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13.5px] font-medium text-[#16141f]">
                Today&apos;s Visits
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#3a1b2d] ring-1 ring-[#e8e5ec]">
                <CalendarCheck className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <div>
              <p className="font-mono-num text-[28px] font-medium leading-none tracking-[-0.03em] text-[#16141f]">
                {todayConfirmedCount}/{todayBookings.length}
              </p>
              <div className="mt-2.5 flex items-center gap-2 text-[11.5px]">
                <span className="inline-flex h-[22px] items-center rounded-full bg-[#faf0f4] px-2 font-semibold text-[#ad4278]">
                  Active
                </span>
                <span className="text-[#5c5969]">On schedule</span>
              </div>
            </div>
          </div>

          <div className="flex min-h-[156px] flex-col justify-between rounded-[18px] bg-[#f5f3f7] p-4 transition-all duration-300 ease-out hover:-translate-y-0.5 hover:bg-[#efebf3]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13.5px] font-medium text-[#16141f]">
                Upcoming
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#3a1b2d] ring-1 ring-[#e8e5ec]">
                <Clock className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <div>
              <p className="font-mono-num text-[28px] font-medium leading-none tracking-[-0.03em] text-[#16141f]">
                {confirmedUpcoming}
              </p>
              <div className="mt-2.5 flex items-center gap-2 text-[11.5px]">
                <span className="inline-flex h-[22px] items-center rounded-full bg-[#ecfdf5] px-2 font-semibold text-[#209e54]">
                  Confirmed
                </span>
                <span className="text-[#5c5969]">of {bookings.length}</span>
              </div>
            </div>
          </div>

          <div className="flex min-h-[156px] flex-col justify-between rounded-[18px] bg-[#f5f3f7] p-4 transition-all duration-300 ease-out hover:-translate-y-0.5 hover:bg-[#efebf3]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13.5px] font-medium text-[#16141f]">
                Show-Up Rate
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#3a1b2d] ring-1 ring-[#e8e5ec]">
                <Activity className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <div>
              <p className="font-mono-num text-[28px] font-medium leading-none tracking-[-0.03em] text-[#16141f]">
                {attendancePct}%
              </p>
              <div className="mt-2.5 flex items-center gap-2 text-[11.5px]">
                <span
                  className={`inline-flex h-[22px] items-center rounded-full px-2 font-semibold ${
                    noShowCount > 0
                      ? "bg-[#fef2f2] text-[#dc2626]"
                      : "bg-[#ecfdf5] text-[#209e54]"
                  }`}
                >
                  {noShowCount} no-show
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Col 3: Booking Activity Stacked Hatched Bar Chart */}
        <div className="sw-card flex flex-col justify-between p-4 sm:p-[18px] md:col-span-2 lg:col-span-1">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-[17px] font-medium tracking-[-0.015em] text-[#16141f]">
                Booking Activity
              </h2>
              <p className="mt-0.5 text-[12.5px] text-[#5c5969]">
                Confirmed and completed visits around today
              </p>
            </div>
            <span className="inline-flex h-8 shrink-0 items-center rounded-full px-3 text-[12px] font-medium text-[#5c5969] ring-1 ring-inset ring-[#e8e5ec]">
              8 days
            </span>
          </div>

          <div className="sw-inset mt-4 flex flex-1 flex-col justify-between p-4">
            <div className="flex items-center justify-between gap-2 text-[12px]">
              <span className="font-medium text-[#16141f]">Daily Volume</span>
              <div className="flex items-center gap-3 text-[11.5px] text-[#5c5969]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#ad4278]" />
                  Confirmed
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#3a1b2d]" />
                  History
                </span>
              </div>
            </div>

            <div className="mt-5 grid h-[178px] grid-cols-8 items-end gap-2">
              {barDays.map((day) => {
                const confirmedH = Math.round((day.confirmed / maxBar) * 100);
                const otherH = Math.round((day.other / maxBar) * 100);
                return (
                  <div
                    key={day.key}
                    className="flex h-full flex-col items-center justify-end"
                    title={`${day.label}: ${day.confirmed} confirmed, ${day.other} past`}
                  >
                    <div className="flex h-[142px] w-full max-w-[26px] flex-col justify-end gap-1">
                      {day.confirmed > 0 && (
                        <div
                          className="sw-rose-hatch w-full rounded-[8px] transition-all duration-300"
                          style={{ height: `${Math.max(18, confirmedH)}%` }}
                        />
                      )}
                      {day.other > 0 && (
                        <div
                          className="w-full rounded-[8px] bg-[#3a1b2d] transition-all duration-300"
                          style={{ height: `${Math.max(18, otherH)}%` }}
                        />
                      )}
                      {day.total === 0 && (
                        <div className="h-2 w-full rounded-full bg-[#e6e2ec]" />
                      )}
                    </div>
                    <span
                      className={`mt-2 text-[11px] ${
                        day.isToday
                          ? "font-semibold text-[#ad4278]"
                          : "font-medium text-[#8f8c9c]"
                      }`}
                    >
                      {day.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Row 2: Finexy Asymmetric 1 : 2 Split */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="flex flex-col gap-4">
          <div className="sw-card p-4 sm:p-[18px]">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[15px] font-medium text-[#16141f]">
                Reminder Delivery
              </h2>
              <span className="font-mono-num text-[13px] font-medium text-[#5c5969]">
                {reminderPct}%
              </span>
            </div>

            <div className="sw-striped-track mt-3.5 h-2.5 w-full overflow-hidden rounded-full">
              <div
                className="h-full rounded-full bg-[#ad4278] transition-all duration-500"
                style={{ width: `${Math.max(10, reminderPct)}%` }}
              />
            </div>

            <div className="mt-3 flex items-center justify-between text-[12.5px]">
              <span className="font-mono-num font-semibold text-[#16141f]">
                {sentReminders} sent{" "}
                <span className="font-sans font-normal text-[#5c5969]">out of</span>
              </span>
              <span className="font-mono-num font-medium text-[#5c5969]">
                {totalReminders} queued
              </span>
            </div>

            <div className="mt-4 border-t border-[#f0edf4] pt-3.5">
              <ReminderRunnerButton />
            </div>
          </div>

          <div className="sw-card flex-1 p-4 sm:p-[18px]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#f5f3f7] text-[#3a1b2d]">
                  <Users className="h-4 w-4" aria-hidden="true" />
                </span>
                <h2 className="text-[15px] font-medium text-[#16141f]">
                  Team on Floor
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab("/dashboard/staff")}
                className="inline-flex h-9 items-center gap-1 rounded-full bg-[#f5f3f7] px-3.5 text-[12.5px] font-medium text-[#16141f] transition-all duration-300 ease-out hover:bg-[#ece7f0]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Manage
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              {staffCards.slice(0, 2).map((member, idx) => (
                <button
                  key={member.id}
                  type="button"
                  onClick={() => onNavigateTab("/dashboard/calendar")}
                  className={`relative flex min-h-[132px] flex-col justify-between overflow-hidden rounded-[18px] p-4 text-left transition-all duration-300 ease-out hover:-translate-y-0.5 ${
                    idx === 0
                      ? "bg-[#3a1b2d] text-white"
                      : "bg-gradient-to-br from-[#c7528c] to-[#7c2954] text-white"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/18 px-2 py-0.5 text-[10.5px] font-medium">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#4ade80]" />
                      Active
                    </span>
                    <ArrowUpRight className="h-4 w-4 text-white/75" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="truncate text-[14px] font-semibold">{member.name}</p>
                    <p className="mt-0.5 truncate text-[11.5px] text-white/75">
                      {member.roleTitle}
                    </p>
                    <p className="mt-2 font-mono-num text-[12px] font-semibold text-[#f8d0e1]">
                      {member.count} booking{member.count === 1 ? "" : "s"} today
                    </p>
                  </div>
                </button>
              ))}
            </div>

            {staffCards.length > 2 && (
              <div className="mt-3 flex items-center justify-between rounded-[14px] bg-[#f5f3f7] px-3.5 py-2.5 text-[12.5px]">
                <span className="font-medium text-[#16141f]">
                  {staffCards[2].name}{" "}
                  <span className="font-normal text-[#5c5969]">
                    · {staffCards[2].roleTitle}
                  </span>
                </span>
                <span className="font-mono-num font-semibold text-[#ad4278]">
                  {staffCards[2].count} today
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="sw-card flex flex-col p-4 sm:p-[18px] lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-[17px] font-medium tracking-[-0.015em] text-[#16141f]">
                Today&apos;s Schedule
              </h2>
              <p className="mt-0.5 text-[12.5px] text-[#5c5969]">
                {todayStart.toFormat("EEEE, MMMM d, yyyy")} · {business.timezone}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigateTab("/dashboard/calendar")}
                className="inline-flex h-9 items-center rounded-[14px] bg-[#f5f3f7] px-3.5 text-[12.5px] font-medium text-[#16141f] transition-all duration-300 ease-out hover:bg-[#ece7f0]"
              >
                Day grid
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab("/dashboard/bookings")}
                className="inline-flex h-9 items-center rounded-[14px] bg-white px-3.5 text-[12.5px] font-medium text-[#16141f] ring-1 ring-inset ring-[#e8e5ec] transition-all duration-300 ease-out hover:bg-[#f5f3f7]"
              >
                All bookings
              </button>
            </div>
          </div>

          {todayBookings.length === 0 ? (
            <div className="sw-inset mt-4 flex flex-1 flex-col items-center justify-center p-10 text-center text-[13.5px] text-[#5c5969]">
              <p>No appointments scheduled for today yet.</p>
              <div className="mt-3 flex gap-3">
                <button
                  type="button"
                  onClick={() => onNavigateTab("/dashboard/calendar")}
                  className="font-medium text-[#ad4278] hover:underline"
                >
                  Open calendar
                </button>
                <Link
                  href={`/b/${business.slug}`}
                  className="font-medium text-[#3a1b2d] hover:underline"
                >
                  Book a walk-in
                </Link>
              </div>
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full border-collapse text-left text-[12.5px]">
                <thead>
                  <tr className="bg-[#f5f3f7] text-[11.5px] font-medium text-[#5c5969]">
                    <th className="rounded-l-[14px] py-2.5 pl-3.5 pr-2 font-medium">
                      Time
                    </th>
                    <th className="px-2 py-2.5 font-medium">Customer</th>
                    <th className="px-2 py-2.5 font-medium">Service &amp; Staff</th>
                    <th className="px-2 py-2.5 font-medium">Status &amp; Deposit</th>
                    <th className="rounded-r-[14px] py-2.5 pl-2 pr-3.5 text-right font-medium">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f0edf4]">
                  {todayBookings.map((booking) => (
                    <tr
                      key={booking.id}
                      className="transition-all duration-300 ease-out hover:bg-[#faf8fb]"
                    >
                      <td className="whitespace-nowrap py-3 pl-3.5 pr-2">
                        <p className="font-mono-num font-semibold text-[#16141f]">
                          {formatTimeInZone(booking.startAtIso, business.timezone)}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#8f8c9c]">
                          {formatDuration(booking.serviceDurationMinutes)}
                        </p>
                      </td>
                      <td className="px-2 py-3">
                        <Link
                          href={`/dashboard/bookings/${booking.id}`}
                          className="font-semibold text-[#16141f] hover:text-[#ad4278]"
                        >
                          {booking.customerName}
                        </Link>
                        <p className="mt-0.5 max-w-[140px] truncate text-[11px] text-[#8f8c9c]">
                          {booking.customerEmail}
                        </p>
                      </td>
                      <td className="px-2 py-3">
                        <p className="font-medium text-[#16141f]">
                          {booking.serviceName}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#5c5969]">
                          {booking.staffName}
                        </p>
                      </td>
                      <td className="px-2 py-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <BookingStatusBadge status={booking.status} />
                          <span className="font-mono-num text-[11.5px] font-semibold text-[#16141f]">
                            {formatMoney(booking.depositCents, business.currency)}
                          </span>
                        </div>
                        <div className="mt-1">
                          <DepositStatusBadge status={booking.depositStatus} />
                        </div>
                      </td>
                      <td className="py-3 pl-2 pr-3.5">
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          <BookingActionsClient
                            bookingId={booking.id}
                            currentStatus={booking.status}
                            compact
                          />
                          <Link
                            href={`/dashboard/bookings/${booking.id}`}
                            className="rounded-full bg-[#f5f3f7] px-2.5 py-1 text-[11.5px] font-medium text-[#16141f] transition-all duration-300 ease-out hover:bg-[#3a1b2d] hover:text-white"
                          >
                            Details
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function CalendarTabView({ snapshot }: { snapshot: ConsoleSnapshot }) {
  const { business, staff, bookings, todayIso } = snapshot;
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    if (typeof window !== "undefined") {
      const q = new URLSearchParams(window.location.search).get("date");
      if (q && /^\d{4}-\d{2}-\d{2}$/.test(q)) return q;
    }
    return todayIso;
  });

  const safeDayStart = useMemo(() => {
    const dt = DateTime.fromISO(selectedDate, { zone: business.timezone }).startOf(
      "day"
    );
    return dt.isValid
      ? dt
      : DateTime.fromISO(todayIso, { zone: business.timezone }).startOf("day");
  }, [selectedDate, todayIso, business.timezone]);

  const dayStartMs = safeDayStart.toMillis();
  const dayEndMs = safeDayStart.plus({ days: 1 }).toMillis();
  const prevDate = safeDayStart.minus({ days: 1 }).toISODate()!;
  const nextDate = safeDayStart.plus({ days: 1 }).toISODate()!;
  const dayIso = safeDayStart.toISODate()!;
  const dayOfWeek = safeDayStart.weekday % 7;

  const staffList = useMemo(() => {
    return staff
      .filter((m) => m.isActive)
      .map((member) => {
        const dayBookings = bookings
          .filter((b) => {
            if (b.staffId !== member.id) return false;
            const ms = Date.parse(b.startAtIso);
            return ms >= dayStartMs && ms < dayEndMs;
          })
          .sort((a, b) => Date.parse(a.startAtIso) - Date.parse(b.startAtIso));

        return {
          ...member,
          wh: member.workingHours.find((w) => w.dayOfWeek === dayOfWeek) ?? null,
          dayOff: member.daysOff.find((d) => d.date === dayIso) ?? null,
          activeBreaks: member.breaks.filter(
            (b) => b.dayOfWeek === null || b.dayOfWeek === dayOfWeek
          ),
          dayBookings,
        };
      });
  }, [staff, bookings, dayStartMs, dayEndMs, dayOfWeek, dayIso]);

  let minHour = 8;
  let maxHour = 18;
  for (const s of staffList) {
    if (s.wh?.isWorking) {
      minHour = Math.min(minHour, Math.floor(parseHhMmToMinutes(s.wh.startTime) / 60));
      maxHour = Math.max(maxHour, Math.ceil(parseHhMmToMinutes(s.wh.endTime) / 60));
    }
    for (const b of s.dayBookings) {
      const startDt = DateTime.fromISO(b.startAtIso, { zone: business.timezone });
      const endDt = DateTime.fromISO(b.endAtIso, { zone: business.timezone });
      minHour = Math.min(minHour, startDt.hour);
      maxHour = Math.max(maxHour, endDt.minute > 0 ? endDt.hour + 1 : endDt.hour);
    }
  }
  if (maxHour <= minHour) maxHour = minHour + 10;

  const totalHours = maxHour - minHour;
  const gridHeightPx = totalHours * HOUR_PX;
  const startMinuteOfDay = minHour * 60;
  const rulerHours = Array.from({ length: totalHours + 1 }, (_, idx) => minHour + idx);

  function pickDate(nextIso: string) {
    setSelectedDate(nextIso);
    if (typeof window !== "undefined") {
      const url =
        nextIso === todayIso
          ? "/dashboard/calendar"
          : `/dashboard/calendar?date=${nextIso}`;
      window.history.replaceState(null, "", url);
    }
  }

  return (
    <div className="space-y-4">
      <div className="sw-card flex flex-wrap items-center justify-between gap-4 p-4 sm:px-5">
        <div>
          <h2 className="text-[17px] font-medium tracking-[-0.015em] text-[#16141f]">
            {safeDayStart.toFormat("EEEE, MMMM d, yyyy")}
          </h2>
          <p className="mt-0.5 text-[12.5px] text-[#5c5969]">
            {staffList.length} active staff columns · {business.timezone}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-full bg-[#f5f3f7] p-1">
            <button
              type="button"
              onClick={() => pickDate(prevDate)}
              className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[12.5px] font-medium text-[#5c5969] transition-all duration-300 ease-out hover:bg-white hover:text-[#16141f]"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Prev
            </button>
            <button
              type="button"
              onClick={() => pickDate(todayIso)}
              className="rounded-full bg-white px-3.5 py-1.5 text-[12.5px] font-semibold text-[#ad4278] shadow-xs transition-all duration-300 ease-out hover:bg-[#faf0f4]"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => pickDate(nextDate)}
              className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[12.5px] font-medium text-[#5c5969] transition-all duration-300 ease-out hover:bg-white hover:text-[#16141f]"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <input
            type="date"
            aria-label="Jump to date"
            value={dayIso}
            onChange={(e) => {
              if (e.target.value) pickDate(e.target.value);
            }}
            className="h-9 rounded-full border border-[#e8e5ec] bg-[#f5f3f7] px-3.5 font-mono-num text-[12px] text-[#16141f]"
          />
        </div>
      </div>

      {/* Mobile staff cards */}
      <div className="space-y-4 md:hidden">
        {staffList.map((member) => (
          <section key={member.id} className="sw-card overflow-hidden p-4">
            <div className="border-b border-[#f0edf4] pb-3">
              <h3 className="text-[15px] font-semibold text-[#16141f]">{member.name}</h3>
              <p className="text-[12px] text-[#5c5969]">{member.roleTitle}</p>
              <div className="mt-1.5 font-mono-num text-[12px]">
                {member.dayOff ? (
                  <span className="text-[#b45309]">Day off: {member.dayOff.reason}</span>
                ) : member.wh && member.wh.isWorking ? (
                  <span className="text-[#ad4278]">
                    Shift: {member.wh.startTime} - {member.wh.endTime}
                  </span>
                ) : (
                  <span className="text-[#8f8c9c]">Off schedule</span>
                )}
              </div>
              {!member.dayOff && member.wh?.isWorking && member.activeBreaks.length > 0 && (
                <p className="mt-1 font-mono-num text-[11px] text-[#5c5969]">
                  Break:{" "}
                  {member.activeBreaks
                    .map((b) => `${b.startTime}-${b.endTime} (${b.label})`)
                    .join(", ")}
                </p>
              )}
            </div>

            <div className="mt-3 space-y-2">
              {member.dayBookings.length === 0 ? (
                <p className="py-4 text-center text-[12.5px] text-[#8f8c9c]">
                  No bookings on this day.
                </p>
              ) : (
                member.dayBookings.map((booking) => {
                  const isCancelled = booking.status === "CANCELLED";
                  return (
                    <Link
                      key={booking.id}
                      href={`/dashboard/bookings/${booking.id}`}
                      className={`block rounded-[16px] px-3.5 py-3 transition-all duration-300 ease-out ${
                        isCancelled
                          ? "bg-[#f5f3f7] text-[#5c5969]"
                          : "bg-[#faf0f4] text-[#16141f] hover:bg-[#f3d8e4]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-num text-[12px] font-semibold text-[#ad4278]">
                          {formatTimeInZone(booking.startAtIso, business.timezone)} -{" "}
                          {formatTimeInZone(booking.endAtIso, business.timezone)}
                        </span>
                        <BookingStatusBadge status={booking.status} />
                      </div>
                      <p className="mt-1 text-[13.5px] font-semibold">
                        {booking.customerName}
                      </p>
                      <p className="text-[12px] text-[#5c5969]">{booking.serviceName}</p>
                    </Link>
                  );
                })
              )}
            </div>
          </section>
        ))}
      </div>

      {/* Desktop fluid staff columns */}
      <div className="sw-card hidden overflow-x-auto p-3 md:block">
        <div className="min-w-[740px] overflow-hidden rounded-[16px] border border-[#f0edf4]">
          <div className="flex border-b border-[#f0edf4] bg-[#f5f3f7]">
            <div className="w-16 shrink-0 border-r border-[#ece8f1] px-2 py-3.5 text-right text-[11px] font-medium uppercase tracking-wide text-[#8f8c9c]">
              Time
            </div>
            <div
              className="grid flex-1 divide-x divide-[#ece8f1]"
              style={{
                gridTemplateColumns: `repeat(${Math.max(1, staffList.length)}, minmax(220px, 1fr))`,
              }}
            >
              {staffList.map((member) => (
                <div key={member.id} className="px-4 py-3.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-[14.5px] font-semibold text-[#16141f]">
                      {member.name}
                    </h3>
                    <span className="rounded-full bg-white px-2.5 py-0.5 font-mono-num text-[11px] font-semibold text-[#ad4278]">
                      {member.dayBookings.length} appt
                    </span>
                  </div>
                  <p className="text-[12px] text-[#5c5969]">{member.roleTitle}</p>
                  <div className="mt-1.5 font-mono-num text-[11px]">
                    {member.dayOff ? (
                      <span className="font-medium text-[#b45309]">
                        Day off: {member.dayOff.reason}
                      </span>
                    ) : member.wh && member.wh.isWorking ? (
                      <span className="font-medium text-[#16141f]">
                        Shift: {member.wh.startTime} - {member.wh.endTime}
                      </span>
                    ) : (
                      <span className="text-[#8f8c9c]">Off schedule</span>
                    )}
                  </div>
                  {!member.dayOff && member.wh?.isWorking && member.activeBreaks.length > 0 && (
                    <p className="mt-0.5 font-mono-num text-[10.5px] text-[#8f8c9c]">
                      Break:{" "}
                      {member.activeBreaks
                        .map((b) => `${b.startTime}-${b.endTime}`)
                        .join(", ")}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="flex">
            <div
              className="relative w-16 shrink-0 border-r border-[#ece8f1] bg-[#f5f3f7]"
              style={{ height: `${gridHeightPx}px` }}
            >
              {rulerHours.map((hr, idx) => {
                if (idx === rulerHours.length - 1) return null;
                return (
                  <div
                    key={hr}
                    className="absolute right-0 left-0 border-t border-[#ece8f1] pr-2 pt-1 text-right font-mono-num text-[11px] text-[#8f8c9c]"
                    style={{ top: `${idx * HOUR_PX}px`, height: `${HOUR_PX}px` }}
                  >
                    {String(hr).padStart(2, "0")}:00
                  </div>
                );
              })}
            </div>

            <div
              className="grid flex-1 divide-x divide-[#ece8f1]"
              style={{
                gridTemplateColumns: `repeat(${Math.max(1, staffList.length)}, minmax(220px, 1fr))`,
              }}
            >
              {staffList.map((member) => {
                const positioned = layoutBookingsForRuler(
                  member.dayBookings,
                  business.timezone
                );
                return (
                  <div
                    key={member.id}
                    className="relative bg-white"
                    style={{ height: `${gridHeightPx}px` }}
                  >
                    {rulerHours.map((hr, idx) => {
                      if (idx === rulerHours.length - 1) return null;
                      return (
                        <div
                          key={hr}
                          className="pointer-events-none absolute right-0 left-0 border-t border-[#f3f0f6]"
                          style={{ top: `${idx * HOUR_PX}px`, height: `${HOUR_PX}px` }}
                        >
                          <div className="mt-[33px] border-t border-dashed border-[#f5f3f7]" />
                        </div>
                      );
                    })}

                    {(!member.wh || !member.wh.isWorking || member.dayOff) && (
                      <div
                        className="sw-striped-track pointer-events-none absolute inset-0 opacity-70"
                        aria-hidden="true"
                      />
                    )}

                    {!member.dayOff &&
                      member.wh?.isWorking &&
                      member.activeBreaks.map((brk, idx) => {
                        const bStart = parseHhMmToMinutes(brk.startTime);
                        const bEnd = parseHhMmToMinutes(brk.endTime);
                        const top = ((bStart - startMinuteOfDay) / 60) * HOUR_PX;
                        const height = Math.max(16, ((bEnd - bStart) / 60) * HOUR_PX);
                        return (
                          <div
                            key={`${brk.label}-${idx}`}
                            className="pointer-events-none absolute right-1.5 left-1.5 rounded-[10px] border border-dashed border-[#d9d4e0] bg-[#f5f3f7] px-2.5 py-0.5 font-mono-num text-[10.5px] text-[#5c5969]"
                            style={{ top: `${top}px`, height: `${height}px` }}
                          >
                            {brk.label}
                          </div>
                        );
                      })}

                    {positioned.map(({ booking, startMin, endMin, lane, totalLanes }) => {
                      const top = ((startMin - startMinuteOfDay) / 60) * HOUR_PX + 2;
                      const height = Math.max(
                        38,
                        ((endMin - startMin) / 60) * HOUR_PX - 4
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
                            left: `calc(${leftPct}% + 5px)`,
                            width: `calc(${widthPct}% - 10px)`,
                          }}
                          className={`absolute z-10 overflow-hidden rounded-[12px] border px-2.5 py-1.5 transition-all duration-300 ease-out ${
                            isCancelled
                              ? "border-[#e8e5ec] bg-[#f5f3f7] text-[#5c5969] hover:bg-[#ece7f0]"
                              : "border-[#f3d8e4] bg-[#faf0f4] text-[#16141f] hover:border-[#ad4278] hover:bg-[#f3d8e4]"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-mono-num truncate text-[11px] font-semibold text-[#ad4278]">
                              {formatTimeInZone(booking.startAtIso, business.timezone)}
                            </span>
                            {height >= 44 && (
                              <span className="shrink-0 text-[10.5px] font-medium text-[#5c5969]">
                                {isCancelled
                                  ? "Cancelled"
                                  : booking.status === "COMPLETED"
                                    ? "Done"
                                    : "Booked"}
                              </span>
                            )}
                          </div>
                          <p className="truncate text-[12.5px] font-semibold">
                            {booking.customerName}
                          </p>
                          {height >= 54 && (
                            <p className="truncate text-[11px] text-[#5c5969]">
                              {booking.serviceName}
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

      <div className="flex flex-wrap items-center gap-5 px-2 text-[12px] text-[#5c5969]">
        <span className="inline-flex items-center gap-2">
          <span className="h-3 w-3 rounded border border-[#f3d8e4] bg-[#faf0f4]" />
          Active booking block
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-3 w-3 rounded border border-[#e8e5ec] bg-[#f5f3f7]" />
          Cancelled
        </span>
        <span className="inline-flex items-center gap-2">
          <BookingStatusBadge status="CONFIRMED" />
          <span>Click any appointment block for full details</span>
        </span>
      </div>
    </div>
  );
}

function BookingsTabView({ snapshot }: { snapshot: ConsoleSnapshot }) {
  const { business, bookings } = snapshot;
  const [activeFilter, setActiveFilter] = useState<string>("ALL");

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("status");
    if (q && STATUS_TABS.some((t) => t.key === q)) {
      setActiveFilter(q);
    }
  }, []);

  const filtered = useMemo(() => {
    if (activeFilter === "ALL") return bookings;
    return bookings.filter((b) => b.status === activeFilter);
  }, [bookings, activeFilter]);

  function handleSelectFilter(key: string) {
    setActiveFilter(key);
    if (typeof window !== "undefined") {
      const nextUrl =
        key === "ALL" ? "/dashboard/bookings" : `/dashboard/bookings?status=${key}`;
      window.history.replaceState(null, "", nextUrl);
    }
  }

  return (
    <div className="space-y-4">
      <BookingsScrollRestore />

      <div className="sw-card p-4 sm:p-[18px]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-[17px] font-medium tracking-[-0.015em] text-[#16141f]">
              Bookings Ledger
            </h2>
            <p className="mt-0.5 text-[12.5px] text-[#5c5969]">
              {filtered.length} record{filtered.length === 1 ? "" : "s"} shown ·{" "}
              {business.timezone}
            </p>
          </div>

          <BookingStatusTabs
            tabs={STATUS_TABS}
            activeFilter={activeFilter}
            onSelectFilter={handleSelectFilter}
          />
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full border-collapse text-left text-[13px]">
            <thead>
              <tr className="bg-[#f5f3f7] text-[12px] font-medium text-[#5c5969]">
                <th className="rounded-l-[14px] px-4 py-3 font-medium">When</th>
                <th className="px-4 py-3 font-medium">Customer</th>
                <th className="px-4 py-3 font-medium">Service &amp; Staff</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Deposit</th>
                <th className="rounded-r-[14px] px-4 py-3 text-right font-medium">
                  Action
                </th>
              </tr>
            </thead>
            <tbody key={activeFilter} className="console-dissolve divide-y divide-[#f0edf4]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-[#5c5969]">
                    {activeFilter === "ALL" ? (
                      <div className="space-y-2">
                        <p>No bookings yet.</p>
                        <p className="text-[12.5px]">
                          Share your booking page to receive your first appointment:{" "}
                          <Link
                            href={`/b/${business.slug}`}
                            className="font-medium text-[#ad4278] underline underline-offset-4"
                          >
                            Open /b/{business.slug}
                          </Link>
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <p>
                          No bookings match the{" "}
                          <span className="font-semibold text-[#16141f]">
                            {STATUS_TABS.find((t) => t.key === activeFilter)?.label ??
                              activeFilter}
                          </span>{" "}
                          status.
                        </p>
                        <p className="text-[12.5px]">
                          <button
                            type="button"
                            onClick={() => handleSelectFilter("ALL")}
                            className="font-medium text-[#ad4278] underline underline-offset-4"
                          >
                            Show all bookings
                          </button>
                        </p>
                      </div>
                    )}
                  </td>
                </tr>
              ) : (
                filtered.map((booking) => {
                  const detailHref =
                    activeFilter !== "ALL"
                      ? `/dashboard/bookings/${booking.id}?status=${activeFilter}`
                      : `/dashboard/bookings/${booking.id}`;
                  return (
                    <tr
                      key={booking.id}
                      className="transition-all duration-300 ease-out hover:bg-[#faf8fb]"
                    >
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <p className="font-mono-num text-[12.5px] font-semibold text-[#16141f]">
                          {formatDateInZone(booking.startAtIso, business.timezone)}
                        </p>
                        <p className="font-mono-num text-[11.5px] text-[#8f8c9c]">
                          {formatTimeInZone(booking.startAtIso, business.timezone)}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-[#16141f]">
                          {booking.customerName}
                        </p>
                        <p className="max-w-[180px] truncate text-[11.5px] text-[#8f8c9c]">
                          {booking.customerEmail}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-medium text-[#16141f]">
                          {booking.serviceName}
                        </p>
                        <p className="text-[11.5px] text-[#5c5969]">
                          {booking.staffName}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <BookingStatusBadge status={booking.status} />
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex flex-col items-start gap-1">
                          <span className="font-mono-num text-[12.5px] font-semibold text-[#16141f]">
                            {formatMoney(booking.depositCents, business.currency)}
                          </span>
                          <DepositStatusBadge status={booking.depositStatus} />
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <BookingOpenLink
                          href={detailHref}
                          className="inline-flex items-center rounded-full bg-[#f5f3f7] px-3.5 py-1.5 text-[12px] font-medium text-[#16141f] transition-all duration-300 ease-out hover:bg-[#3a1b2d] hover:text-white"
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
    </div>
  );
}

export function ConsoleTabsClient({
  snapshot,
  activeTab,
  onNavigateTab,
}: {
  snapshot: ConsoleSnapshot;
  activeTab: ConsoleTabId;
  onNavigateTab: (href: string) => void;
}) {
  return (
    <div key={activeTab} className="console-dissolve">
      {activeTab === "overview" && (
        <OverviewTabView snapshot={snapshot} onNavigateTab={onNavigateTab} />
      )}
      {activeTab === "calendar" && <CalendarTabView snapshot={snapshot} />}
      {activeTab === "bookings" && <BookingsTabView snapshot={snapshot} />}
      {activeTab === "services" && (
        <ServicesManagerClient
          initialServices={snapshot.services}
          currency={snapshot.business.currency}
        />
      )}
      {activeTab === "staff" && <StaffManagerClient initialStaff={snapshot.staff} />}
      {activeTab === "settings" && (
        <SettingsManagerClient
          initialSettings={{
            name: snapshot.business.name,
            category: snapshot.business.category,
            description: snapshot.business.description,
            address: snapshot.business.address,
            phone: snapshot.business.phone,
            timezone: snapshot.business.timezone,
            slotIntervalMinutes: snapshot.business.slotIntervalMinutes,
            bufferMinutes: snapshot.business.bufferMinutes,
            minNoticeMinutes: snapshot.business.minNoticeMinutes,
            maxAdvanceDays: snapshot.business.maxAdvanceDays,
            cancellationWindowHours: snapshot.business.cancellationWindowHours,
          }}
          paymentModeLabel={snapshot.paymentModeLabel}
        />
      )}
    </div>
  );
}
