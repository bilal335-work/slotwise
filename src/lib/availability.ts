import { DateTime } from "luxon";

export interface AvailabilityBusinessRules {
  timezone: string;
  slotIntervalMinutes: number;
  bufferMinutes: number;
  minNoticeMinutes: number;
  maxAdvanceDays: number;
}

export interface AvailabilityWorkingHour {
  dayOfWeek: number;
  isWorking: boolean;
  startTime: string;
  endTime: string;
}

export interface AvailabilityBreak {
  dayOfWeek: number | null;
  label: string;
  startTime: string;
  endTime: string;
}

export interface AvailabilityDayOff {
  date: string;
}

export interface AvailabilityBooking {
  id: string;
  startAt: Date;
  endAt: Date;
  bufferMinutes: number;
  status: string;
}

export interface AvailabilityStaffInput {
  id: string;
  name: string;
  roleTitle: string;
  isActive: boolean;
  workingHours: AvailabilityWorkingHour[];
  breaks: AvailabilityBreak[];
  daysOff: AvailabilityDayOff[];
  bookings: AvailabilityBooking[];
}

export interface AvailableSlot {
  startAt: string;
  endAt: string;
  localTimeLabel: string;
  localDate: string;
  availableStaffIds: string[];
}

function parseHhMm(hhmm: string): { hour: number; minute: number } | null {
  const match = /^(\d{2}):(\d{2})$/.exec(hhmm.trim());
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;
  return { hour, minute };
}

/**
 * Resolves a YYYY-MM-DD + HH:mm wall-clock time in the business timezone.
 * Luxon naturally handles DST transitions: nonexistent spring-forward times shift
 * forward to the valid post-jump minute, and fall-back times resolve cleanly.
 */
export function resolveLocalDateTime(
  dateStr: string,
  hhmm: string,
  timezone: string
): DateTime | null {
  const dateParts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  const timeParts = parseHhMm(hhmm);
  if (!dateParts || !timeParts) return null;

  const dt = DateTime.fromObject(
    {
      year: Number(dateParts[1]),
      month: Number(dateParts[2]),
      day: Number(dateParts[3]),
      hour: timeParts.hour,
      minute: timeParts.minute,
      second: 0,
      millisecond: 0,
    },
    { zone: timezone }
  );

  return dt.isValid ? dt : null;
}

export function computeStaffSlotsForDay(params: {
  dateStr: string;
  business: AvailabilityBusinessRules;
  durationMinutes: number;
  staff: AvailabilityStaffInput;
  now?: Date;
  excludeBookingId?: string;
}): Array<{ startAt: Date; endAt: Date; localTimeLabel: string }> {
  const { dateStr, business, durationMinutes, staff, excludeBookingId } = params;
  const now = params.now ?? new Date();

  if (!staff.isActive || durationMinutes <= 0) {
    return [];
  }

  const targetDay = DateTime.fromISO(dateStr, { zone: business.timezone }).startOf("day");
  if (!targetDay.isValid) {
    return [];
  }

  const todayInZone = DateTime.fromJSDate(now, { zone: business.timezone }).startOf("day");
  const maxDayInZone = todayInZone.plus({ days: business.maxAdvanceDays });
  if (targetDay < todayInZone || targetDay > maxDayInZone) {
    return [];
  }

  if (staff.daysOff.some((off) => off.date === dateStr)) {
    return [];
  }

  // Luxon weekday is 1 (Mon) .. 7 (Sun); % 7 converts to 0 (Sun) .. 6 (Sat)
  const dayOfWeek = targetDay.weekday % 7;
  const hours = staff.workingHours.find((w) => w.dayOfWeek === dayOfWeek);
  if (!hours || !hours.isWorking) {
    return [];
  }

  const workStart = resolveLocalDateTime(dateStr, hours.startTime, business.timezone);
  const workEnd = resolveLocalDateTime(dateStr, hours.endTime, business.timezone);
  if (!workStart || !workEnd || workEnd <= workStart) {
    return [];
  }

  // Include timezone abbreviation on DST transition days so repeated fall-back hours stay distinct
  const isDstTransitionDay = workStart.offset !== workEnd.offset;

  const breakWindows = staff.breaks
    .filter((brk) => brk.dayOfWeek === null || brk.dayOfWeek === dayOfWeek)
    .map((brk) => {
      const start = resolveLocalDateTime(dateStr, brk.startTime, business.timezone);
      const end = resolveLocalDateTime(dateStr, brk.endTime, business.timezone);
      if (!start || !end || end <= start) return null;
      return { startMs: start.toMillis(), endMs: end.toMillis() };
    })
    .filter((w): w is { startMs: number; endMs: number } => w !== null);

  const activeBookings = staff.bookings
    .filter((b) => b.status !== "CANCELLED" && b.id !== excludeBookingId)
    .map((b) => ({
      startMs: b.startAt.getTime(),
      blockedEndMs: b.endAt.getTime() + b.bufferMinutes * 60_000,
    }));

  const earliestAllowedMs = now.getTime() + business.minNoticeMinutes * 60_000;
  const durationMs = durationMinutes * 60_000;
  const stepMs = Math.max(5, business.slotIntervalMinutes) * 60_000;
  const bufferMs = Math.max(0, business.bufferMinutes) * 60_000;
  const workStartMs = workStart.toMillis();
  const workEndMs = workEnd.toMillis();

  const slots: Array<{ startAt: Date; endAt: Date; localTimeLabel: string }> = [];

  // Step in elapsed UTC milliseconds so DST gaps are skipped cleanly and repeated hours keep exact durations
  for (let cursorMs = workStartMs; cursorMs + durationMs <= workEndMs; cursorMs += stepMs) {
    const slotEndMs = cursorMs + durationMs;

    if (cursorMs < earliestAllowedMs) {
      continue;
    }

    const hitsBreak = breakWindows.some(
      (brk) => cursorMs < brk.endMs && slotEndMs > brk.startMs
    );
    if (hitsBreak) {
      continue;
    }

    const candidateBlockedEndMs = slotEndMs + bufferMs;
    const hitsBooking = activeBookings.some(
      (b) => cursorMs < b.blockedEndMs && candidateBlockedEndMs > b.startMs
    );
    if (hitsBooking) {
      continue;
    }

    const localStart = DateTime.fromMillis(cursorMs, { zone: business.timezone });
    slots.push({
      startAt: new Date(cursorMs),
      endAt: new Date(slotEndMs),
      localTimeLabel: isDstTransitionDay
        ? localStart.toFormat("h:mm a ZZZZ")
        : localStart.toFormat("h:mm a"),
    });
  }

  return slots;
}

export function computeAvailableSlotsForDay(params: {
  dateStr: string;
  business: AvailabilityBusinessRules;
  durationMinutes: number;
  staffList: AvailabilityStaffInput[];
  staffId?: string;
  now?: Date;
  excludeBookingId?: string;
}): AvailableSlot[] {
  const { dateStr, business, durationMinutes, staffList, staffId, now, excludeBookingId } = params;

  const selectedStaff =
    staffId && staffId !== "any"
      ? staffList.filter((s) => s.id === staffId)
      : staffList;

  const slotMap = new Map<
    number,
    { startAt: Date; endAt: Date; localTimeLabel: string; availableStaffIds: string[] }
  >();

  for (const staff of selectedStaff) {
    const staffSlots = computeStaffSlotsForDay({
      dateStr,
      business,
      durationMinutes,
      staff,
      now,
      excludeBookingId,
    });

    for (const slot of staffSlots) {
      const key = slot.startAt.getTime();
      const existing = slotMap.get(key);
      if (existing) {
        existing.availableStaffIds.push(staff.id);
      } else {
        slotMap.set(key, {
          startAt: slot.startAt,
          endAt: slot.endAt,
          localTimeLabel: slot.localTimeLabel,
          availableStaffIds: [staff.id],
        });
      }
    }
  }

  return Array.from(slotMap.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([, value]) => ({
      startAt: value.startAt.toISOString(),
      endAt: value.endAt.toISOString(),
      localTimeLabel: value.localTimeLabel,
      localDate: dateStr,
      availableStaffIds: value.availableStaffIds,
    }));
}
