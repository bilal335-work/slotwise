# Slotwise Architecture

Slotwise is a Next.js App Router application backed by Prisma and SQLite. It keeps business rules, timezone math, atomic slot locking, and reminder state in small server modules under `src/lib/` so both Route Handlers and Vitest tests run against the exact same code.

## Data Model

The Prisma schema in [prisma/schema.prisma](../prisma/schema.prisma) models:

- `User` and `Business`: One owner account (`role = "OWNER"`) owns one `Business` with its IANA timezone, slot interval, buffer time, minimum notice, max advance window, and cancellation cutoff hours.
- `Service`: Duration in minutes, price in cents, deposit in cents, and active flag.
- `StaffMember`, `StaffWorkingHour`, `StaffBreak`, `StaffDayOff`: Per-staff weekly hours (`dayOfWeek` 0..6), daily breaks (`dayOfWeek` nullable for all working days), and specific date overrides (`YYYY-MM-DD`).
- `Booking`: Customer contact details, UTC `startAt` and `endAt`, captured `bufferMinutes`, status (`CONFIRMED`, `COMPLETED`, `CANCELLED`, `NO_SHOW`), deposit status, payment reference, and a random `manageToken`.
- `StaffTimeBlock`: One row per occupied UTC epoch minute `(staffId, blockStartMinute)` with a composite `@@unique([staffId, blockStartMinute])` constraint.
- `Reminder`: Scheduled email records (`CONFIRMATION`, `REMINDER_24H`, `REMINDER_2H`) with status (`PENDING`, `SENT`, `CANCELLED`, `FAILED`) and delivery notes.

## Timezone and DST Availability Engine

Slot generation lives in [src/lib/availability.ts](../src/lib/availability.ts) using Luxon:

1. Each staff member's local working hours (`HH:mm` on `YYYY-MM-DD` in `business.timezone`) are converted to UTC instants.
2. The engine walks candidate start times in elapsed UTC milliseconds by `slotIntervalMinutes`. Walking in UTC instead of naive wall-clock loops prevents phantom slots during spring-forward jumps and keeps appointment durations exact across fall-back repeated hours.
3. On DST transition days where `workStart.offset !== workEnd.offset`, slot labels include the zone abbreviation (`1:00 AM PDT` vs `1:00 AM PST`) so customers can tell repeated hours apart.
4. Candidates are filtered against minimum notice (`now + minNoticeMinutes`), max advance days, staff days off, staff breaks, and active bookings (`[startAt, endAt + bufferMinutes)`).

## Concurrent Double-Booking Protection

In SQLite, two concurrent `prisma.$transaction` calls start with deferred reads and can both observe an empty slot before either writes. Slotwise prevents double bookings at the database constraint layer in [src/lib/bookings.ts](../src/lib/bookings.ts):

1. Inside the transaction, `createBookingAtomic` creates the `Booking` row and inserts one `StaffTimeBlock` row per minute covered by `[startAt, endAt + bufferMinutes)`.
2. If two requests collide on the same staff member and overlapping minutes, SQLite enforces `@@unique([staffId, blockStartMinute])` and rejects the second insert with Prisma error `P2002`.
3. When a specific staff member was requested, the transaction aborts and the API returns `409 Conflict` with a plain message.
4. When `"any"` (First available) was requested, `createBookingAtomic` retries up to three times so another free staff member can take the booking cleanly, only returning `409` once all eligible staff are full.
5. Cancelling or rescheduling deletes the booking's `StaffTimeBlock` rows in the same transaction so the time reopens immediately.

## Payments and Cancellation Policy

Deposit handling lives in [src/lib/payments.ts](../src/lib/payments.ts):

- **Demo Payment Mode (default)**: When `STRIPE_SECRET_KEY` and `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` aren't configured, `chargeDeposit` records a simulated `demo_dep_*` reference (`HELD_DEMO`) and `refundDeposit` marks eligible cancellations `REFUNDED_DEMO`.
- **Optional Stripe Test Mode**: When Stripe test keys are set, `createStripeDepositIntent` creates a `PaymentIntent`, `chargeDeposit` verifies `intent.status === "succeeded"` and amount match (`HELD_STRIPE`), and `refundDeposit` issues a Stripe refund (`REFUNDED_STRIPE`).
- **Policy Cutoff**: Cancelling at least `cancellationWindowHours` before `startAt` refunds the deposit; cancelling inside the window sets `FORFEITED_DEMO` (or `FORFEITED_STRIPE`).

## Reminder Worker and Real Provider Design

Reminder scheduling and dispatch live in [src/lib/reminders/service.ts](../src/lib/reminders/service.ts), with a CLI runner in [src/scripts/run-reminders.ts](../src/scripts/run-reminders.ts):

- Confirming or rescheduling creates `PENDING` rows for `CONFIRMATION`, `REMINDER_24H`, and `REMINDER_2H` (skipping reminders whose target time is already in the past).
- Cancelling flips `PENDING` reminders to `CANCELLED`.
- `processDueReminders()` queries `PENDING` rows where `scheduledFor <= now` and `booking.status === "CONFIRMED"`, logs a `[DEMO EMAIL STUB]` note, and marks them `SENT`.

### Moving to a Real Email Provider in Production

To replace the stub with a provider like Resend or Postmark:

1. Swap `sendStubbedEmail` in `src/lib/reminders/service.ts` with an HTTP call to the provider's transactional email API, storing the returned message ID in `deliveryNote`.
2. Add an `attempts` counter and `lastError` column on `Reminder` so transient network failures stay `PENDING` for exponential backoff instead of silently dropping.
3. Run `npm run reminders:run` on a 1-to-5-minute cron schedule (or move dispatch into a worker queue) and add an atomic claim step (`UPDATE ... WHERE status = 'PENDING'`) if multiple worker replicas run at once.
