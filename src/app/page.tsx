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

  return (
    <div className="min-h-screen bg-[#fbf9f6] text-[#241419]">
      <header className="border-b border-[#e2d7cf] bg-[#ffffff]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <Logo size={24} />
            <span className="font-display text-xl font-extrabold tracking-tight text-[#241419]">
              Slotwise
            </span>
          </Link>
          <nav className="flex flex-wrap items-center gap-4 text-sm font-medium text-[#6f5f63] sm:gap-5">
            <Link
              href={`/b/${DEMO_BUSINESS_SLUG}`}
              className="transition hover:text-[#241419]"
            >
              Demo booking page
            </Link>
            <Link href="/login" className="transition hover:text-[#241419]">
              Sign in
            </Link>
            <Link
              href="/signup"
              className="rounded-sm border border-[#5c1a24] bg-[#ffffff] px-3.5 py-2 text-xs font-semibold text-[#5c1a24] transition hover:bg-[#5c1a24]/10 sm:text-sm"
            >
              Create shop account
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <section className="grid gap-10 border-b border-[#e2d7cf] pb-12 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-7">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#5c1a24]">
              Appointment scheduling &amp; deposits
            </p>
            <h1 className="font-display mt-3 text-4xl font-extrabold leading-[1.03] tracking-[-0.03em] text-[#241419] sm:text-6xl">
              Online booking and deposits, built for neighborhood shops.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#6f5f63] sm:text-lg">
              Slotwise lets barbers, clinics, studios, and repair shops put their real
              calendar online. Customers pick a service, choose a staff member or first
              available opening, hold their slot with a deposit, and manage changes from
              one link.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3 sm:gap-4">
              <Link
                href={`/b/${DEMO_BUSINESS_SLUG}`}
                className="inline-flex items-center gap-2 rounded-sm bg-[#5c1a24] px-5 py-3 text-sm font-semibold text-[#fbf9f6] transition hover:bg-[#47131c]"
              >
                Open fictional demo shop
                <ArrowRight className="h-4 w-4" />
              </Link>
              <DemoLoginButton
                label="One-click demo owner login"
                className="inline-flex items-center justify-center rounded-sm border border-[#241419] bg-[#ffffff] px-5 py-3 text-sm font-semibold text-[#241419] transition hover:bg-[#f4efe8] disabled:opacity-60"
              />
            </div>

            <dl className="mt-10 grid max-w-xl grid-cols-1 border-y border-[#e2d7cf] bg-[#ffffff] sm:grid-cols-12">
              <div className="border-b border-[#e2d7cf] px-4 py-3.5 sm:col-span-5 sm:border-b-0 sm:border-r">
                <dt className="font-mono-num text-[11px] uppercase tracking-wider text-[#6f5f63]">
                  Slot engine
                </dt>
                <dd className="mt-1 text-sm font-semibold text-[#241419]">
                  DST-safe timezone math &amp; atomic locks
                </dd>
              </div>
              <div className="border-b border-[#e2d7cf] px-4 py-3.5 sm:col-span-3 sm:border-b-0 sm:border-r">
                <dt className="font-mono-num text-[11px] uppercase tracking-wider text-[#6f5f63]">
                  Deposits
                </dt>
                <dd className="mt-1 text-sm font-semibold text-[#241419]">
                  Demo Payment Mode
                </dd>
              </div>
              <div className="px-4 py-3.5 sm:col-span-4">
                <dt className="font-mono-num text-[11px] uppercase tracking-wider text-[#6f5f63]">
                  Reminders
                </dt>
                <dd className="mt-1 text-sm font-semibold text-[#241419]">
                  Scheduled records + worker
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-sm border border-[#e2d7cf] border-t-2 border-t-[#5c1a24] bg-[#ffffff] lg:col-span-5">
            <div className="flex items-start justify-between gap-3 border-b border-[#e2d7cf] px-5 py-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5c1a24]">
                  Fictional Demo Shop Ledger
                </p>
                <h2 className="font-display mt-1 text-2xl font-extrabold tracking-tight text-[#241419]">
                  {demoBusiness?.name ?? "Bramwell Barber Shop"}
                </h2>
                <p className="mt-1 font-mono-num text-xs text-[#6f5f63]">
                  {demoBusiness?.address ?? "Portland, OR"}
                </p>
              </div>
              <span className="shrink-0 rounded-[2px] border border-[#e2d7cf] bg-[#f4efe8] px-2 py-1 font-mono-num text-[11px] text-[#6f5f63]">
                {demoBusiness?.timezone ?? "America/Los_Angeles"}
              </span>
            </div>

            <div className="border-b border-[#e2d7cf] bg-[#fbf9f6] px-5 py-2">
              <p className="font-mono-num text-[11px] font-medium uppercase tracking-wider text-[#6f5f63]">
                Live services time ruler (SQLite)
              </p>
            </div>

            <ul className="divide-y divide-[#e2d7cf]">
              {(demoBusiness?.services ?? []).map((service) => (
                <li
                  key={service.id}
                  className="flex items-stretch justify-between text-sm"
                >
                  <div className="relative w-20 shrink-0 border-r border-[#e2d7cf] px-3 py-3 font-mono-num text-xs text-[#6f5f63]">
                    <span
                      className="absolute -right-[1px] top-4 h-[1px] w-1.5 bg-[#b08a3c]"
                      aria-hidden="true"
                    />
                    {formatDuration(service.durationMinutes)}
                  </div>
                  <div className="flex flex-1 items-center justify-between gap-3 px-4 py-3">
                    <div>
                      <p className="font-semibold text-[#241419]">{service.name}</p>
                      <p className="font-mono-num text-xs text-[#6f5f63]">
                        {formatMoney(service.depositCents)} deposit
                      </p>
                    </div>
                    <span className="font-mono-num shrink-0 font-semibold text-[#241419]">
                      {formatMoney(service.priceCents)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>

            <div className="border-t border-[#e2d7cf] bg-[#f4efe8] px-5 py-3.5 text-xs text-[#6f5f63]">
              <p>
                <span className="font-semibold text-[#241419]">Staff:</span>{" "}
                {(demoBusiness?.staff ?? []).map((s) => s.name).join(", ")}
              </p>
              <p className="mt-1 font-mono-num">
                Policy: {demoBusiness?.cancellationWindowHours ?? 24}h notice for deposit
                refunds, {demoBusiness?.bufferMinutes ?? 10} min buffer between visits.
              </p>
            </div>
          </div>
        </section>

        <BookingSpotlight
          staffNames={(demoBusiness?.staff ?? []).map((s) => s.name)}
          bufferMinutes={demoBusiness?.bufferMinutes ?? 10}
          cancellationWindowHours={demoBusiness?.cancellationWindowHours ?? 24}
        />

        <section className="mt-12 grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#241419]">
              How a booking moves through Slotwise
            </h2>
            <div className="mt-5 divide-y divide-[#e2d7cf] rounded-sm border border-[#e2d7cf] bg-[#ffffff]">
              <div className="flex items-start gap-4 p-5">
                <span className="font-mono-num w-9 shrink-0 border-r border-[#e2d7cf] pr-3 text-base font-semibold text-[#5c1a24]">
                  01
                </span>
                <div>
                  <h3 className="text-base font-semibold text-[#241419]">
                    Real staff schedules, breaks, and timezone rules
                  </h3>
                  <p className="mt-1 max-w-[68ch] text-sm leading-relaxed text-[#6f5f63]">
                    Slots are computed in the shop&apos;s IANA timezone across daylight
                    saving transitions, skipping each staff member&apos;s breaks, days
                    off, minimum notice window, and appointment buffers.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-4 p-5">
                <span className="font-mono-num w-9 shrink-0 border-r border-[#e2d7cf] pr-3 text-base font-semibold text-[#5c1a24]">
                  02
                </span>
                <div>
                  <h3 className="text-base font-semibold text-[#241419]">
                    Concurrent double-booking protection
                  </h3>
                  <p className="mt-1 max-w-[68ch] text-sm leading-relaxed text-[#6f5f63]">
                    Bookings reserve minute-level staff lock rows inside a database
                    transaction. If two customers submit the same opening at the exact
                    same time, only one succeeds and the second gets a clean conflict
                    prompt.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-4 p-5">
                <span className="font-mono-num w-9 shrink-0 border-r border-[#e2d7cf] pr-3 text-base font-semibold text-[#5c1a24]">
                  03
                </span>
                <div>
                  <h3 className="text-base font-semibold text-[#241419]">
                    Self-serve manage links &amp; honest policy enforcement
                  </h3>
                  <p className="mt-1 max-w-[68ch] text-sm leading-relaxed text-[#6f5f63]">
                    Every confirmation includes a unique manage link where customers can
                    reschedule or cancel. Refunds and forfeitures follow the shop&apos;s
                    cancellation cutoff window automatically.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <aside className="rounded-sm border border-[#e2d7cf] border-t-2 border-t-[#b08a3c] bg-[#f4efe8] p-6 lg:col-span-4">
            <h2 className="font-display text-xl font-bold tracking-tight text-[#241419]">
              Honest demo scope
            </h2>
            <p className="mt-3 max-w-[68ch] text-sm leading-relaxed text-[#6f5f63]">
              Slotwise runs locally on SQLite with zero paid API keys. Unless Stripe test
              keys are configured in your environment, deposit holds and refunds run in
              Demo Payment Mode.
            </p>
            <p className="mt-3 max-w-[68ch] text-sm leading-relaxed text-[#6f5f63]">
              Confirmation and reminder emails are stored as scheduled records and marked
              sent by a local stub worker, with delivery notes logged in the database.
            </p>
            <div className="mt-5 border-t border-[#e2d7cf] pt-4 text-xs text-[#6f5f63]">
              <p className="font-semibold text-[#241419]">Demo owner credentials</p>
              <p className="mt-1 font-mono-num">owner@demo.slotwise.app</p>
              <p className="font-mono-num">demo-barber-login</p>
            </div>
          </aside>
        </section>
      </main>
    </div>
  );
}
