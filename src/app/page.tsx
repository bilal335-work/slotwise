import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { prisma } from "@/lib/db";
import { DEMO_BUSINESS_SLUG, ensureDemoBusiness } from "@/lib/demo-seed";
import { formatDuration, formatMoney } from "@/lib/format";
import { DemoLoginButton } from "@/components/DemoLoginButton";
import { Logo } from "@/components/Logo";
import { BookingSpotlight } from "@/components/BookingSpotlight";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  await ensureDemoBusiness();
  const demoBusiness = await prisma.business.findUnique({
    where: { slug: DEMO_BUSINESS_SLUG },
    include: {
      services: { where: { isActive: true }, orderBy: { sortOrder: "asc" } },
      staff: { where: { isActive: true }, orderBy: { createdAt: "asc" } },
    },
  });

  const services = demoBusiness?.services ?? [];
  const staff = demoBusiness?.staff ?? [];

  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 rounded-[3px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <Logo size={24} />
            <span className="font-display text-xl tracking-tight text-ink">
              Slotwise
            </span>
          </Link>
          <nav className="flex flex-wrap items-center gap-4 text-sm font-medium text-ink-2 sm:gap-6">
            <Link
              href={`/b/${DEMO_BUSINESS_SLUG}`}
              className="rounded-[3px] transition hover:text-ink"
            >
              Demo booking page
            </Link>
            <Link
              href="/login"
              className="rounded-[3px] transition hover:text-ink"
            >
              Sign in
            </Link>
            <Link
              href="/signup"
              className="rounded-[3px] border border-ink bg-surface px-3.5 py-2 text-xs font-semibold text-ink transition hover:bg-surface-2 sm:text-sm"
            >
              Create shop account
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <section className="grid gap-12 border-b border-line pb-16 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-7">
            <div className="flex items-center gap-2.5">
              <span className="h-[1px] w-8 bg-accent" aria-hidden="true" />
              <p className="font-mono-num text-[11px] font-medium uppercase tracking-[0.16em] text-ink-2">
                Appointment diary &amp; deposit ledger
              </p>
            </div>

            <h1 className="font-display mt-4 text-4xl leading-[1.04] tracking-[-0.03em] text-ink sm:text-6xl">
              Deposits that hold the chair, and a diary that stays honest.
            </h1>

            <p className="mt-6 max-w-[64ch] text-base leading-relaxed text-ink-2 sm:text-lg">
              Slotwise gives barbers, clinics, studios, and repair shops a real-time
              booking ledger. Customers choose a service, pick a staff column or first
              open slot, hold their time with a deposit, and reschedule from a single link.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                href={`/b/${DEMO_BUSINESS_SLUG}`}
                className="inline-flex items-center gap-2 rounded-[3px] bg-accent px-5 py-3 text-sm font-semibold text-on-accent transition hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                Open fictional demo shop
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <DemoLoginButton
                label="One-click demo owner login"
                className="inline-flex items-center justify-center rounded-[3px] border border-ink bg-surface px-5 py-3 text-sm font-semibold text-ink transition hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-60"
              />
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line pt-4 font-mono-num text-xs text-ink-2">
              <span>Local SQLite diary</span>
              <span aria-hidden="true">/</span>
              <span>DST-safe minute locks</span>
              <span aria-hidden="true">/</span>
              <span>Demo Payment Mode</span>
              <span aria-hidden="true">/</span>
              <span>Stub email reminders</span>
            </div>
          </div>

          <aside
            aria-label="Fictional demo shop diary page"
            className="overflow-hidden rounded-[6px] border border-line bg-surface lg:col-span-5"
          >
            <div className="bg-teal px-5 py-5 text-on-teal">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-mono-num text-[11px] uppercase tracking-[0.14em] text-on-teal/75">
                    Fictional Demo Shop Ledger
                  </p>
                  <h2 className="font-display mt-1.5 text-2xl leading-tight text-on-teal">
                    {demoBusiness?.name ?? "Bramwell Barber Shop"}
                  </h2>
                  <p className="mt-1 font-mono-num text-xs text-on-teal/80">
                    {demoBusiness?.address ?? "Portland, OR"}
                  </p>
                </div>
                <span className="shrink-0 rounded-[3px] border border-on-teal/25 bg-teal-mid px-2.5 py-1 font-mono-num text-[11px] text-on-teal">
                  {demoBusiness?.timezone ?? "America/Los_Angeles"}
                </span>
              </div>
            </div>

            <div className="flex border-b border-line bg-surface-2 font-mono-num text-[11px] font-medium uppercase tracking-wider text-ink-2">
              <div className="w-24 shrink-0 border-r border-line px-3 py-2">
                Time ruler
              </div>
              <div className="flex flex-1 items-center justify-between px-4 py-2">
                <span>Service</span>
                <span>Price / Deposit</span>
              </div>
            </div>

            <ul className="divide-y divide-line">
              {services.map((service, index) => (
                <li
                  key={service.id}
                  className="flex items-stretch justify-between text-sm"
                >
                  <div className="relative flex w-24 shrink-0 flex-col justify-center border-r border-line bg-paper px-3 py-3.5 font-mono-num text-xs text-ink-2">
                    <span
                      className={`absolute -right-[1px] top-4 h-[1px] w-2 ${
                        index === 0 ? "bg-accent" : "bg-ink-2"
                      }`}
                      aria-hidden="true"
                    />
                    <span className="font-medium text-ink">
                      {formatDuration(service.durationMinutes)}
                    </span>
                    <span className="mt-0.5 text-[10px] text-ink-2">
                      {String(9 + index).padStart(2, "0")}:00
                    </span>
                  </div>
                  <div className="flex flex-1 items-center justify-between gap-3 px-4 py-3.5">
                    <p className="font-semibold text-ink">{service.name}</p>
                    <div className="shrink-0 text-right font-mono-num">
                      <p className="text-sm font-semibold text-ink">
                        {formatMoney(service.priceCents)}
                      </p>
                      <p className="text-[11px] text-ink-2">
                        {formatMoney(service.depositCents)} dep.
                      </p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <div className="border-t border-line bg-surface-2 px-5 py-4 text-xs text-ink-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono-num text-[11px] font-medium uppercase tracking-wider text-ink">
                  Staff columns:
                </span>
                {staff.map((member) => (
                  <span
                    key={member.id}
                    className="rounded-[3px] border border-line bg-surface px-2 py-0.5 font-medium text-ink"
                  >
                    {member.name}
                  </span>
                ))}
              </div>
              <p className="mt-2 font-mono-num text-[11px] text-ink-2">
                Policy: {demoBusiness?.cancellationWindowHours ?? 24}h notice for deposit
                refunds, {demoBusiness?.bufferMinutes ?? 10} min buffer between visits.
              </p>
            </div>
          </aside>
        </section>

        <BookingSpotlight
          staffNames={staff.map((s) => s.name)}
          bufferMinutes={demoBusiness?.bufferMinutes ?? 10}
          cancellationWindowHours={demoBusiness?.cancellationWindowHours ?? 24}
        />

        <section className="mt-16 grid gap-8 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-8">
            <div className="flex items-center gap-2.5">
              <span className="h-[1px] w-6 bg-accent" aria-hidden="true" />
              <p className="font-mono-num text-[11px] font-medium uppercase tracking-[0.14em] text-ink-2">
                Ledger workflow
              </p>
            </div>
            <h2 className="font-display mt-3 text-2xl leading-[1.15] text-ink sm:text-3xl">
              How a booking moves through Slotwise
            </h2>

            <ol className="mt-6 divide-y divide-line overflow-hidden rounded-[6px] border border-line bg-surface">
              <li className="flex items-stretch">
                <div className="relative flex w-16 shrink-0 items-start justify-center border-r border-line bg-paper py-6 font-mono-num text-sm font-semibold text-accent">
                  <span
                    className="absolute -right-[1px] top-7 h-[1px] w-2 bg-accent"
                    aria-hidden="true"
                  />
                  01
                </div>
                <div className="p-6">
                  <h3 className="text-base font-semibold text-ink">
                    Real staff schedules, breaks, and timezone rules
                  </h3>
                  <p className="mt-1.5 max-w-[65ch] text-sm leading-relaxed text-ink-2">
                    Slots are computed in the shop&apos;s IANA timezone across daylight
                    saving transitions, skipping each staff member&apos;s breaks, days
                    off, minimum notice window, and appointment buffers.
                  </p>
                </div>
              </li>
              <li className="flex items-stretch">
                <div className="relative flex w-16 shrink-0 items-start justify-center border-r border-line bg-paper py-6 font-mono-num text-sm font-semibold text-ink">
                  <span
                    className="absolute -right-[1px] top-7 h-[1px] w-2 bg-ink-2"
                    aria-hidden="true"
                  />
                  02
                </div>
                <div className="p-6">
                  <h3 className="text-base font-semibold text-ink">
                    Concurrent double-booking protection
                  </h3>
                  <p className="mt-1.5 max-w-[65ch] text-sm leading-relaxed text-ink-2">
                    Bookings reserve minute-level staff lock rows inside a database
                    transaction. If two customers submit the same opening at the exact
                    same time, only one succeeds and the second gets a clean conflict
                    prompt.
                  </p>
                </div>
              </li>
              <li className="flex items-stretch">
                <div className="relative flex w-16 shrink-0 items-start justify-center border-r border-line bg-paper py-6 font-mono-num text-sm font-semibold text-ink">
                  <span
                    className="absolute -right-[1px] top-7 h-[1px] w-2 bg-ink-2"
                    aria-hidden="true"
                  />
                  03
                </div>
                <div className="p-6">
                  <h3 className="text-base font-semibold text-ink">
                    Self-serve manage links &amp; honest policy enforcement
                  </h3>
                  <p className="mt-1.5 max-w-[65ch] text-sm leading-relaxed text-ink-2">
                    Every confirmation includes a unique manage link where customers can
                    reschedule or cancel. Refunds and forfeitures follow the shop&apos;s
                    cancellation cutoff window automatically.
                  </p>
                </div>
              </li>
            </ol>
          </div>

          <aside className="rounded-[6px] border border-teal bg-teal p-6 text-on-teal lg:col-span-4">
            <p className="font-mono-num text-[11px] font-medium uppercase tracking-[0.14em] text-on-teal/75">
              Fictional Demo Scope
            </p>
            <h2 className="font-display mt-2 text-2xl leading-tight text-on-teal">
              Honest local setup
            </h2>
            <p className="mt-4 max-w-[65ch] text-sm leading-relaxed text-on-teal/85">
              Slotwise runs locally on SQLite with zero paid API keys. Unless Stripe test
              keys are configured in your environment, deposit holds and refunds run in
              Demo Payment Mode.
            </p>
            <p className="mt-3 max-w-[65ch] text-sm leading-relaxed text-on-teal/85">
              Confirmation and reminder emails are stored as scheduled records and marked
              sent by a local stub worker, with delivery notes logged in the database.
            </p>
            <div className="mt-6 rounded-[3px] border border-on-teal/20 bg-teal-mid p-4 font-mono-num text-xs">
              <p className="font-semibold text-on-teal">
                Demo owner credentials
              </p>
              <p className="mt-1.5 text-on-teal/90">
                owner@demo.slotwise.app
              </p>
              <p className="text-on-teal/90">demo-barber-login</p>
            </div>
          </aside>
        </section>
      </main>

      <footer className="mt-16 border-t border-line bg-surface">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-6 text-xs text-ink-2 sm:px-6">
          <div className="flex items-center gap-3">
            <Logo size={20} />
            <span className="font-display text-base text-ink">Slotwise</span>
            <span className="font-mono-num">
              Fictional demo shop: Bramwell Barber Shop (SQLite local store)
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-4 font-mono-num">
            <Link href={`/b/${DEMO_BUSINESS_SLUG}`} className="hover:text-ink">
              Demo booking
            </Link>
            <Link href="/login" className="hover:text-ink">
              Owner login
            </Link>
            <Link href="/signup" className="hover:text-ink">
              Create account
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
