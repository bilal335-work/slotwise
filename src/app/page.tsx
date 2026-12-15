import Link from "next/link";
import { ArrowRight, CalendarDays, Clock, ShieldCheck } from "lucide-react";
import { prisma } from "@/lib/db";
import { DEMO_BUSINESS_SLUG, ensureDemoBusiness } from "@/lib/demo-seed";
import { formatDuration, formatMoney } from "@/lib/format";
import { DemoLoginButton } from "@/components/DemoLoginButton";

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
    <div className="min-h-screen bg-[#faf6ef] text-[#1c1917]">
      <header className="border-b border-[#ddd5c7] bg-[#fffdf9]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="h-3 w-3 rounded-sm bg-[#a84225]" aria-hidden="true" />
            <span className="font-display text-xl font-semibold tracking-tight">
              Slotwise
            </span>
          </Link>
          <nav className="flex items-center gap-5 text-sm font-medium text-[#57534e]">
            <Link
              href={`/b/${DEMO_BUSINESS_SLUG}`}
              className="transition hover:text-[#1c1917]"
            >
              Demo booking page
            </Link>
            <Link href="/login" className="transition hover:text-[#1c1917]">
              Sign in
            </Link>
            <Link
              href="/signup"
              className="rounded-md bg-[#1c1917] px-3.5 py-2 text-[#faf6ef] transition hover:bg-[#332e2a]"
            >
              Create shop account
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-14">
        <section className="grid gap-10 border-b border-[#ddd5c7] pb-14 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-7">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#a84225]">
              Appointment scheduling &amp; deposits
            </p>
            <h1 className="font-display mt-3 text-4xl font-semibold leading-[1.12] tracking-tight text-[#1c1917] sm:text-5xl">
              Online booking and deposits, built for neighborhood shops.
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-[#57534e]">
              Slotwise lets barbers, clinics, studios, and repair shops put their real
              calendar online. Customers pick a service, choose a staff member or first
              available opening, hold their slot with a deposit, and manage changes from
              one link.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                href={`/b/${DEMO_BUSINESS_SLUG}`}
                className="inline-flex items-center gap-2 rounded-md bg-[#a84225] px-5 py-3 text-sm font-semibold text-[#fffdf9] transition hover:bg-[#8c351d]"
              >
                Open fictional demo shop
                <ArrowRight className="h-4 w-4" />
              </Link>
              <DemoLoginButton
                label="One-click demo owner login"
                className="inline-flex items-center justify-center rounded-md border border-[#1c1917] bg-[#fffdf9] px-5 py-3 text-sm font-semibold text-[#1c1917] transition hover:bg-[#f2ece1] disabled:opacity-60"
              />
            </div>

            <dl className="mt-10 grid max-w-xl grid-cols-1 gap-4 border-t border-[#ddd5c7] pt-6 sm:grid-cols-3">
              <div>
                <dt className="text-xs uppercase tracking-wider text-[#57534e]">
                  Slot engine
                </dt>
                <dd className="mt-1 text-sm font-medium text-[#1c1917]">
                  DST-safe timezone math &amp; atomic locks
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-[#57534e]">
                  Deposits
                </dt>
                <dd className="mt-1 text-sm font-medium text-[#1c1917]">
                  Demo Payment Mode by default
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-[#57534e]">
                  Reminders
                </dt>
                <dd className="mt-1 text-sm font-medium text-[#1c1917]">
                  Scheduled records + stubbed worker
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-lg border border-[#ddd5c7] bg-[#fffdf9] p-6 lg:col-span-5">
            <div className="flex items-start justify-between border-b border-[#ddd5c7] pb-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#a84225]">
                  Fictional Demo Shop
                </p>
                <h2 className="font-display mt-1 text-2xl font-semibold">
                  {demoBusiness?.name ?? "Bramwell Barber Shop"}
                </h2>
                <p className="mt-1 text-xs text-[#57534e]">
                  {demoBusiness?.address ?? "Portland, OR"}
                </p>
              </div>
              <span className="rounded border border-[#ddd5c7] bg-[#f2ece1] px-2 py-1 font-mono-num text-xs text-[#57534e]">
                {demoBusiness?.timezone ?? "America/Los_Angeles"}
              </span>
            </div>

            <div className="mt-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#57534e]">
                Live services from SQLite
              </p>
              <ul className="mt-2 divide-y divide-[#eee7db]">
                {(demoBusiness?.services ?? []).map((service) => (
                  <li
                    key={service.id}
                    className="flex items-center justify-between py-2.5 text-sm"
                  >
                    <div>
                      <p className="font-medium text-[#1c1917]">{service.name}</p>
                      <p className="text-xs text-[#57534e]">
                        {formatDuration(service.durationMinutes)} ·{" "}
                        {formatMoney(service.depositCents)} deposit
                      </p>
                    </div>
                    <span className="font-mono-num font-medium text-[#1c1917]">
                      {formatMoney(service.priceCents)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-4 border-t border-[#ddd5c7] pt-4 text-xs text-[#57534e]">
              <p>
                Staff:{" "}
                {(demoBusiness?.staff ?? []).map((s) => s.name).join(", ")}
              </p>
              <p className="mt-1">
                Policy: {demoBusiness?.cancellationWindowHours ?? 24}h notice for deposit
                refunds, {demoBusiness?.bufferMinutes ?? 10} min buffer between visits.
              </p>
            </div>
          </div>
        </section>

        <section className="mt-12 grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <h2 className="font-display text-2xl font-semibold">
              How a booking moves through Slotwise
            </h2>
            <div className="mt-6 divide-y divide-[#ddd5c7] rounded-lg border border-[#ddd5c7] bg-[#fffdf9]">
              <div className="flex gap-4 p-5">
                <CalendarDays className="mt-0.5 h-5 w-5 shrink-0 text-[#a84225]" />
                <div>
                  <h3 className="text-base font-semibold">
                    1. Real staff schedules, breaks, and timezone rules
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-[#57534e]">
                    Slots are computed in the shop&apos;s IANA timezone across daylight
                    saving transitions, skipping each staff member&apos;s breaks, days
                    off, minimum notice window, and appointment buffers.
                  </p>
                </div>
              </div>
              <div className="flex gap-4 p-5">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#214e3e]" />
                <div>
                  <h3 className="text-base font-semibold">
                    2. Concurrent double-booking protection
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-[#57534e]">
                    Bookings reserve minute-level staff lock rows inside a database
                    transaction. If two customers submit the same opening at the exact
                    same time, only one succeeds and the second gets a clean conflict
                    prompt.
                  </p>
                </div>
              </div>
              <div className="flex gap-4 p-5">
                <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[#a84225]" />
                <div>
                  <h3 className="text-base font-semibold">
                    3. Self-serve manage links &amp; honest policy enforcement
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-[#57534e]">
                    Every confirmation includes a unique manage link where customers can
                    reschedule or cancel. Refunds and forfeitures follow the shop&apos;s
                    cancellation cutoff window automatically.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <aside className="rounded-lg border border-[#ddd5c7] bg-[#f2ece1] p-6 lg:col-span-4">
            <h2 className="font-display text-xl font-semibold">Honest demo scope</h2>
            <p className="mt-3 text-sm leading-relaxed text-[#57534e]">
              Slotwise runs locally on SQLite with zero paid API keys. Unless Stripe test
              keys are configured in your environment, deposit holds and refunds run in
              Demo Payment Mode.
            </p>
            <p className="mt-3 text-sm leading-relaxed text-[#57534e]">
              Confirmation and reminder emails are stored as scheduled records and marked
              sent by a local stub worker, with delivery notes logged in the database.
            </p>
            <div className="mt-5 border-t border-[#ddd5c7] pt-4 text-xs text-[#57534e]">
              <p className="font-semibold text-[#1c1917]">Demo owner credentials</p>
              <p className="mt-1 font-mono-num">owner@demo.slotwise.app</p>
              <p className="font-mono-num">demo-barber-login</p>
            </div>
          </aside>
        </section>
      </main>
    </div>
  );
}
