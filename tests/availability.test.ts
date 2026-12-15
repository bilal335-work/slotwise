import { describe, expect, it } from "vitest";
import { DateTime } from "luxon";
import {
  computeAvailableSlotsForDay,
  computeStaffSlotsForDay,
  type AvailabilityBusinessRules,
  type AvailabilityStaffInput,
} from "@/lib/availability";

const baseBusiness: AvailabilityBusinessRules = {
  timezone: "America/Los_Angeles",
  slotIntervalMinutes: 15,
  bufferMinutes: 10,
  minNoticeMinutes: 60,
  maxAdvanceDays: 30,
};

function makeStaff(overrides?: Partial<AvailabilityStaffInput>): AvailabilityStaffInput {
  return {
    id: "staff-1",
    name: "Hannah Kowalski",
    roleTitle: "Senior Barber",
    isActive: true,
    workingHours: [0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({
      dayOfWeek,
      isWorking: true,
      startTime: "09:00",
      endTime: "17:00",
    })),
    breaks: [],
    daysOff: [],
    bookings: [],
    ...overrides,
  };
}

describe("availability engine", () => {
  it("handles DST spring forward without phantom 2 AM slots", () => {
    // 2026-03-08 in America/Los_Angeles jumps from 01:59 PST to 03:00 PDT
    const now = DateTime.fromISO("2026-03-07T12:00:00", {
      zone: "America/Los_Angeles",
    }).toJSDate();

    const staff = makeStaff({
      workingHours: [
        {
          dayOfWeek: 0, // Sunday 2026-03-08
          isWorking: true,
          startTime: "01:00",
          endTime: "05:00",
        },
      ],
    });

    const slots = computeStaffSlotsForDay({
      dateStr: "2026-03-08",
      business: { ...baseBusiness, slotIntervalMinutes: 30, bufferMinutes: 0 },
      durationMinutes: 30,
      staff,
      now,
    });

    // Real elapsed window is 3 hours (01:00-02:00 PST + 03:00-05:00 PDT) -> 6 slots of 30m
    expect(slots).toHaveLength(6);
    expect(slots.map((s) => s.localTimeLabel)).toEqual([
      "1:00 AM PST",
      "1:30 AM PST",
      "3:00 AM PDT",
      "3:30 AM PDT",
      "4:00 AM PDT",
      "4:30 AM PDT",
    ]);

    // Every slot still lasts an exact 30 UTC minutes across the jump
    for (const slot of slots) {
      expect(slot.endAt.getTime() - slot.startAt.getTime()).toBe(30 * 60_000);
    }
  });

  it("handles DST fall back with distinct repeated 1 AM slots", () => {
    // 2026-11-01 in America/Los_Angeles repeats 01:00-02:00
    const now = DateTime.fromISO("2026-10-31T12:00:00", {
      zone: "America/Los_Angeles",
    }).toJSDate();

    const staff = makeStaff({
      workingHours: [
        {
          dayOfWeek: 0, // Sunday 2026-11-01
          isWorking: true,
          startTime: "00:00",
          endTime: "03:00",
        },
      ],
    });

    const slots = computeStaffSlotsForDay({
      dateStr: "2026-11-01",
      business: { ...baseBusiness, slotIntervalMinutes: 30, bufferMinutes: 0 },
      durationMinutes: 30,
      staff,
      now,
    });

    // Real elapsed window is 4 hours (00:00-02:00 PDT + 01:00-03:00 PST) -> 8 slots of 30m
    expect(slots).toHaveLength(8);
    expect(slots.map((s) => s.localTimeLabel)).toEqual([
      "12:00 AM PDT",
      "12:30 AM PDT",
      "1:00 AM PDT",
      "1:30 AM PDT",
      "1:00 AM PST",
      "1:30 AM PST",
      "2:00 AM PST",
      "2:30 AM PST",
    ]);

    const uniqueTimestamps = new Set(slots.map((s) => s.startAt.toISOString()));
    expect(uniqueTimestamps.size).toBe(8);
  });

  it("enforces buffer time before and after existing bookings", () => {
    const dateStr = "2026-12-16";
    const now = DateTime.fromISO("2026-12-16T07:00:00", {
      zone: "America/Los_Angeles",
    }).toJSDate();

    const bookingStart = DateTime.fromISO("2026-12-16T10:00:00", {
      zone: "America/Los_Angeles",
    }).toJSDate();
    const bookingEnd = DateTime.fromISO("2026-12-16T10:30:00", {
      zone: "America/Los_Angeles",
    }).toJSDate();

    const staff = makeStaff({
      bookings: [
        {
          id: "b1",
          startAt: bookingStart,
          endAt: bookingEnd,
          bufferMinutes: 10,
          status: "CONFIRMED",
        },
      ],
    });

    // 30m service + 10m interval + 10m buffer:
    // 09:20-09:50 + 10m buffer ends at 10:00 (allowed)
    // 09:30-10:00 + 10m buffer overlaps 10:00 (blocked)
    // 10:30 starts inside the 10:00-10:40 blocked window (blocked)
    // 10:40 starts right as buffer ends (allowed)
    const slots = computeStaffSlotsForDay({
      dateStr,
      business: { ...baseBusiness, slotIntervalMinutes: 10, bufferMinutes: 10 },
      durationMinutes: 30,
      staff,
      now,
    });

    const labels = slots.map((s) => s.localTimeLabel);
    expect(labels).toContain("9:20 AM");
    expect(labels).not.toContain("9:30 AM");
    expect(labels).not.toContain("10:00 AM");
    expect(labels).not.toContain("10:30 AM");
    expect(labels).toContain("10:40 AM");
  });

  it("excludes staff breaks and days off", () => {
    const dateStr = "2026-12-17";
    const now = DateTime.fromISO("2026-12-16T12:00:00", {
      zone: "America/Los_Angeles",
    }).toJSDate();

    const staffWithBreak = makeStaff({
      breaks: [
        {
          dayOfWeek: null,
          label: "Lunch",
          startTime: "12:00",
          endTime: "12:45",
        },
      ],
    });

    const slots = computeStaffSlotsForDay({
      dateStr,
      business: { ...baseBusiness, slotIntervalMinutes: 15, bufferMinutes: 0 },
      durationMinutes: 45,
      staff: staffWithBreak,
      now,
    });

    const labels = slots.map((s) => s.localTimeLabel);
    expect(labels).toContain("11:15 AM"); // ends at 12:00
    expect(labels).not.toContain("11:30 AM"); // overlaps 12:00-12:15
    expect(labels).not.toContain("12:00 PM");
    expect(labels).not.toContain("12:30 PM");
    expect(labels).toContain("12:45 PM");

    const staffOff = makeStaff({
      daysOff: [{ date: dateStr }],
    });
    expect(
      computeStaffSlotsForDay({
        dateStr,
        business: baseBusiness,
        durationMinutes: 45,
        staff: staffOff,
        now,
      })
    ).toEqual([]);
  });

  it("enforces minimum notice and maximum advance booking limits", () => {
    const now = DateTime.fromISO("2026-12-15T10:10:00", {
      zone: "America/Los_Angeles",
    }).toJSDate();

    const staff = makeStaff();

    // 60 min notice from 10:10 -> earliest allowed start is 11:10 -> 11:15 slot
    const todaySlots = computeStaffSlotsForDay({
      dateStr: "2026-12-15",
      business: { ...baseBusiness, minNoticeMinutes: 60, maxAdvanceDays: 14 },
      durationMinutes: 30,
      staff,
      now,
    });

    expect(todaySlots[0]?.localTimeLabel).toBe("11:15 AM");

    // 15 days out exceeds maxAdvanceDays=14
    const tooFarSlots = computeStaffSlotsForDay({
      dateStr: "2026-12-30",
      business: { ...baseBusiness, minNoticeMinutes: 60, maxAdvanceDays: 14 },
      durationMinutes: 30,
      staff,
      now,
    });
    expect(tooFarSlots).toEqual([]);
  });

  it("aggregates first-available openings across multiple staff", () => {
    const dateStr = "2026-12-18";
    const now = DateTime.fromISO("2026-12-17T12:00:00", {
      zone: "America/Los_Angeles",
    }).toJSDate();

    const hannah = makeStaff({
      id: "hannah",
      name: "Hannah",
      workingHours: [
        { dayOfWeek: 5, isWorking: true, startTime: "09:00", endTime: "11:00" },
      ],
    });
    const devon = makeStaff({
      id: "devon",
      name: "Devon",
      workingHours: [
        { dayOfWeek: 5, isWorking: true, startTime: "10:00", endTime: "12:00" },
      ],
    });

    const combined = computeAvailableSlotsForDay({
      dateStr,
      business: { ...baseBusiness, slotIntervalMinutes: 60, bufferMinutes: 0 },
      durationMinutes: 60,
      staffList: [hannah, devon],
      staffId: "any",
      now,
    });

    expect(combined.map((s) => s.localTimeLabel)).toEqual([
      "9:00 AM",
      "10:00 AM",
      "11:00 AM",
    ]);
    expect(combined[0].availableStaffIds).toEqual(["hannah"]);
    expect(combined[1].availableStaffIds).toEqual(["hannah", "devon"]);
    expect(combined[2].availableStaffIds).toEqual(["devon"]);
  });
});
