<img src="docs/logo.svg" alt="Slotwise logo" width="64" height="64" />

# Slotwise

Online appointment booking, deposit holds, and staff scheduling for local service shops like barbershops, clinics, studios, and repair shops. Customers pick a service, choose a specific specialist or first available opening, hold their slot with a deposit, and reschedule or cancel through a private manage URL. Owners track held deposits, daily staff columns, breaks, days off, booking statuses, and reminder delivery from one dashboard.

**Live demo:** [https://slotwise.bilalworkfolio.me](https://slotwise.bilalworkfolio.me)

## Screenshots

### Landing page
![Slotwise landing page](docs/screenshots/landing-page.png)

### Owner dashboard overview
![Slotwise owner dashboard](docs/screenshots/dashboard.png)

### Public booking page
![Slotwise public booking page](docs/screenshots/public-booking.png)

### Timezone-aware slot picker
![Slotwise slot picker](docs/screenshots/slot-picker.png)

### Side-by-side staff calendar
![Slotwise staff calendar](docs/screenshots/calendar.png)

### Bookings ledger
![Slotwise bookings ledger](docs/screenshots/bookings.png)

### Booking detail & customer manage link
![Slotwise booking detail](docs/screenshots/booking-detail.png)

### Owner sign in
![Slotwise sign in](docs/screenshots/login.png)

## Tech Stack

- **Framework:** Next.js 15 (App Router) and TypeScript
- **Database:** SQLite with Prisma ORM (auto-bootstrapped via `src/instrumentation.ts` + `src/lib/db-init.ts`)
- **Styling:** Tailwind CSS v4 with scoped landing CSS and Lenis smooth scrolling
- **Timezones:** Luxon for IANA timezone and daylight saving calculations
- **Testing:** Vitest (unit availability + concurrent booking lock tests)

## Local Setup

1. Install dependencies (automatically generates the Prisma client via `postinstall`):

   ```bash
   npm install
   ```

2. Create your environment file from the example:

   ```bash
   cp .env.example .env
   ```

   No paid API keys are required. Leave the Stripe variables unset to run local deposit holds.

3. Push the SQLite schema and seed the sample shop:

   ```bash
   npm run db:push
   npm run db:seed
   ```

4. Start the development server:

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000).

## Sample Shop & Sign-In

The seed populates one fictional business, **Bramwell Barber Shop** (`/b/bramwell-barber`), with three barbers (**Martin Bramwell**, **Hannah Kowalski**, and **Devon Patel**), four services, weekly shifts, daily lunch breaks, a scheduled day off, and sample bookings stored in SQLite.

- **Public booking page:** `/b/bramwell-barber`
- **Owner sign-in:** `/login` (includes a one-click workspace button)
- **Sample owner email:** `owner@demo.slotwise.app`
- **Sample owner password:** `demo-barber-login`

You can also register a separate business account at `/signup`.

## Scripts

- `npm run dev` — start the Next.js development server
- `npm run build` — generate Prisma client and build the production bundle
- `npm run start` — run the production server (triggers SQLite auto-bootstrap on boot)
- `npm run lint` — run TypeScript checks
- `npm run typecheck` — run `tsc --noEmit`
- `npm test` — run Vitest unit, DST, and concurrency tests
- `npm run db:push` — sync `prisma/schema.prisma` to SQLite
- `npm run db:seed` — seed Bramwell Barber Shop (run `npx tsx prisma/seed.ts --reset` to reset data)
- `npm run reminders:run` — run the local stubbed email reminder worker

## Deployment Notes

On production boot (`npm run start`), [src/instrumentation.ts](src/instrumentation.ts) calls [src/lib/db-init.ts](src/lib/db-init.ts) to create the `DATABASE_URL` directory if missing, initialize all SQLite tables and unique indexes idempotently, and seed Bramwell Barber Shop once if the database is empty. Point `DATABASE_URL` to a persistent path outside the release build folder (for example `file:/home/<user>/domains/slotwise.bilalworkfolio.me/data/slotwise.db`) and set `SESSION_SECRET` and `NEXT_PUBLIC_APP_URL`.

## Architecture

See [docs/architecture.md](docs/architecture.md) for the relational schema, DST-safe slot engine, minute-level `StaffTimeBlock` concurrency locks, cancellation refund rules, and reminder queue details.

## Honest Limitations

- **Local deposit mode by default:** Unless `STRIPE_SECRET_KEY` and `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` are configured, Slotwise records deposit holds and refunds locally with `demo_dep_*` references and never charges a real card.
- **Stubbed email reminders:** Confirmation, 24-hour, and 2-hour reminders are persisted in SQLite (`Reminder` table) and marked `SENT` by the local worker (`npm run reminders:run` or the dashboard button) with a `[DEMO EMAIL STUB]` log note rather than sending live SMTP emails.
- **Single-node SQLite:** SQLite fits local development and single-host Node deployments. Multi-instance hosting requires switching the Prisma datasource to PostgreSQL.
- **Fictional sample shop:** Bramwell Barber Shop, its staff, and initial bookings are fictional sample records stored in SQLite; every total shown in the dashboard is computed live from real rows in the database.

## License

MIT. See [LICENSE](LICENSE).
