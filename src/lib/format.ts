import { DateTime } from "luxon";

export function formatMoney(cents: number, currency = "USD"): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) {
    return `${minutes} min`;
  }
  const hours = Math.floor(minutes / 60);
  const rem = minutes % 60;
  return rem === 0 ? `${hours} hr` : `${hours} hr ${rem} min`;
}

export function todayDateInZone(timezone: string, now: Date = new Date()): string {
  return DateTime.fromJSDate(now, { zone: timezone }).toISODate() ?? "2026-12-15";
}

function toLuxon(date: Date | string, timezone: string): DateTime {
  return typeof date === "string"
    ? DateTime.fromISO(date, { zone: timezone })
    : DateTime.fromJSDate(date, { zone: timezone });
}

export function formatDateInZone(date: Date | string, timezone: string): string {
  return toLuxon(date, timezone).toFormat("EEE, MMM d, yyyy");
}

export function formatTimeInZone(date: Date | string, timezone: string): string {
  return toLuxon(date, timezone).toFormat("h:mm a");
}

export function formatTimeWithZoneAbbr(date: Date | string, timezone: string): string {
  return toLuxon(date, timezone).toFormat("h:mm a ZZZZ");
}

export function formatDateTimeInZone(date: Date | string, timezone: string): string {
  return toLuxon(date, timezone).toFormat("EEE, MMM d 'at' h:mm a ZZZZ");
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

const REMINDER_TYPE_LABELS: Record<string, string> = {
  CONFIRMATION: "Confirmation email",
  REMINDER_24H: "24 hour reminder",
  REMINDER_2H: "2 hour reminder",
};

const REMINDER_STATUS_LABELS: Record<string, string> = {
  PENDING: "Pending",
  SENT: "Sent",
  CANCELLED: "Cancelled",
  FAILED: "Failed",
  SKIPPED: "Skipped",
};

export function reminderTypeLabel(type: string): string {
  return REMINDER_TYPE_LABELS[type] ?? type;
}

export function reminderStatusLabel(status: string): string {
  return REMINDER_STATUS_LABELS[status] ?? status;
}

export const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

export const SHORT_DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
