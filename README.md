<img src="docs/logo.svg" alt="Slotwise logo" width="64" height="64" />

# Slotwise

Slotwise is an online appointment booking and deposit management app for local service businesses like barbershops, clinics, studios, and repair shops. Customers pick a service, choose a staff member or first available opening, hold their slot with a deposit, and reschedule or cancel from a private manage link. Business owners manage staff schedules, breaks, days off, services, no-shows, and deposits from one dashboard.

## Screenshots

### Public booking page
![Public booking page](docs/screenshots/public-booking.png)

### Timezone-aware slot picker
![Slot picker](docs/screenshots/slot-picker.png)

### Owner dashboard today view
![Owner dashboard today view](docs/screenshots/dashboard-today.png)

### Booking detail and reminder trail
![Booking detail](docs/screenshots/booking-detail.png)

## Tech Stack

- **Framework**: Next.js 15 (App Router) and TypeScript
- **Database**: SQLite with Prisma ORM
- **Styling**: Tailwind CSS v4
- **Timezones**: Luxon for IANA timezone and daylight saving math
- **Testing**: Vitest

## Local Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create your environment file from the example:

   ```bash
   cp .env.example .env
   ```

   No paid API keys are needed. Leave the Stripe variables commented out to run in Demo Payment Mode.

3. Generate the Prisma client, push the SQLite schema, and seed the fictional demo shop:

   ```bash
   npx prisma generate
   npx prisma db push
   npm run db:seed
   ```

4. Start the development server:

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000).

## Demo Login & Fictional Shop

The seed creates one fictional demo business called **Bramwell Barber Shop** (`/b/bramwell-barber`) with three fictional barbers (**Martin Bramwell**, **Hannah Kowalski**, and **Devon Patel**) and sample bookings stored in SQLite.

- **Public booking page**: `/b/bramwell-barber`
- **Owner login page**: `/login` (includes a one-click demo login button)
- **Demo owner email**: `owner@demo.slotwise.app`
- **Demo owner password**: `demo-barber-login`

You can also create your own separate business account at `/signup`.

## Scripts

- `npm run dev` - start Next.js development server
- `npm run build` - build production bundle
- `npm run start` - run production server
- `npm run typecheck` - run `tsc --noEmit`
- `npm test` - run Vitest unit and concurrency tests
- `npm run db:seed` - seed the fictional demo shop (pass `-- --reset` to reset demo data)
- `npm run reminders:run` - run the local stubbed email reminder worker

## Architecture

See [docs/architecture.md](docs/architecture.md) for the schema design, DST-safe availability engine, minute-level `StaffTimeBlock` concurrency locks, cancellation refund rules, and production email worker notes.

## Honest Limitations

- **Demo Payment Mode by default**: Unless `STRIPE_SECRET_KEY` and `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` are configured with Stripe test keys, Slotwise runs in a clearly labelled Demo Payment Mode. No real card is charged; deposits and refunds are recorded locally with `demo_dep_*` references.
- **Stubbed email delivery**: Confirmation, 24-hour, and 2-hour reminders are persisted in SQLite (`Reminder` table) and marked `SENT` by a local worker (`npm run reminders:run` or the dashboard button), logging a `[DEMO EMAIL STUB]` note rather than sending live SMTP/API emails.
- **Single-node SQLite**: SQLite works well for local development and small single-host setups. Moving to multi-instance hosting requires switching the Prisma datasource to PostgreSQL.
- **Demo sample data**: The seeded shop, staff names, customer bookings, and deposit totals on Bramwell Barber Shop are fictional demo data stored in SQLite; dashboard numbers always reflect real rows in the database.

## License

MIT. See [LICENSE](LICENSE).
