import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { prisma } from "@/lib/db";
import { DEMO_BUSINESS_SLUG, ensureDemoBusiness } from "@/lib/demo-seed";
import { formatDuration, formatMoney } from "@/lib/format";
import { DemoLoginButton } from "@/components/DemoLoginButton";
import { Logo } from "@/components/Logo";

export const dynamic = "force-dynamic";

const CHECKS = [
  {
    title: "The slot is really free",
    body: "Availability is worked out in the shop timezone, across daylight saving changes, with breaks, days off, notice windows and buffers taken out.",
  },
  {
    title: "Two people cannot take the same time",
    body: "Each booking locks the staff member minute by minute inside a database transaction. If two customers submit at once, one gets the slot and the other gets a clear message.",
  },
  {
    title: "The deposit follows the policy",
    body: "Customers hold their time with a deposit. Cancelling inside the cutoff refunds it, cancelling late keeps it, and the manage link applies the same rule every time.",
  },
  {
    title: "Reminders are recorded",
    body: "Confirmation, 24 hour and 2 hour reminders are stored with the booking, so the owner can see what was sent and what is still pending.",
  },
];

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
      <header>
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-5 sm:px-6">
          <Link href="/" className="inline-flex items-center gap-2.5 rounded-lg">
            <Logo size={24} />
            <span className="text-lg font-semibold tracking-tight">Slotwise</span>
          </Link>
          <nav className="flex flex-wrap items-center gap-5 text-sm font-medium text-ink-2">
            <Link href={`/b/${DEMO_BUSINESS_SLUG}`} className="hidden rounded-lg transition hover:text-ink sm:inline">
              Demo booking page
            </Link>
            <Link href="/login" className="rounded-lg transition hover:text-ink">
              Sign in
            </Link>
            <Link
              href="/signup"
              className="rounded-lg border border-line bg-surface px-3.5 py-2 text-sm font-semibold text-ink transition hover:bg-surface-2"
            >
              Create shop account
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-20 pt-10 sm:px-6 sm:pt-16">
        <section className="grid gap-12 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-7">
            <h1 className="max-w-[16ch] text-4xl font-semibold leading-[1.08] tracking-tight sm:text-6xl">
              Booking and deposits for local shops.
            </h1>
            <p className="mt-6 max-w-[62ch] text-base leading-relaxed text-ink-2 sm:text-lg">
              Customers pick a service, choose a staff member or the first open
              slot, hold their time with a deposit, and reschedule or cancel
              from one private link. Owners see the day, the deposits and the
              reminders in one place.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href={`/b/${DEMO_BUSINESS_SLUG}`}
                className="inline-flex items-center gap-2 rounded-lg bg-teal px-5 py-3 text-sm font-semibold text-on-teal transition hover:bg-teal-mid"
              >
                Open the demo booking page
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <DemoLoginButton
                label="Sign in to the demo shop"
                className="inline-flex items-center justify-center rounded-lg border border-line bg-surface px-5 py-3 text-sm font-semibold text-ink transition hover:bg-surface-2 disabled:opacity-60"
              />
            </div>

            <p className="mt-6 text-sm text-ink-2">
              The demo shop is fictional. Payments run in demo mode and no
              real card is charged.
            </p>
          </div>

          <aside
            aria-label="Demo shop services"
            className="rounded-lg bg-surface p-5 sm:p-6 lg:col-span-5"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-lg font-semibold">
                {demoBusiness?.name ?? "Bramwell Barber Shop"}
              </h2>
              <p className="text-[13px] text-ink-2">
                {demoBusiness?.address ?? "Portland, OR"}
              </p>
            </div>
            <p className="mt-1 text-[13px] text-ink-2">
              Fictional demo shop · {demoBusiness?.timezone ?? "America/Los_Angeles"}
            </p>

            <ul className="mt-4 divide-y divide-line border-t border-line">
              {services.map((service) => (
                <li
                  key={service.id}
                  className="flex items-baseline justify-between gap-4 py-3.5 text-sm"
                >
                  <div>
                    <p className="font-medium">{service.name}</p>
                    <p className="mt-0.5 text-[13px] text-ink-2">
                      {formatDuration(service.durationMinutes)}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-mono-num font-medium">
                      {formatMoney(service.priceCents)}
                    </p>
                    <p className="mt-0.5 font-mono-num text-[13px] text-ink-2">
                      {formatMoney(service.depositCents)} deposit
                    </p>
                  </div>
                </li>
              ))}
            </ul>

            <p className="mt-4 border-t border-line pt-4 text-sm leading-relaxed text-ink-2">
              With {staff.map((member) => member.name).join(", ")}.{" "}
              {demoBusiness?.cancellationWindowHours ?? 24} hours notice for a
              deposit refund, {demoBusiness?.bufferMinutes ?? 10} minutes
              between visits.
            </p>
          </aside>
        </section>

        <section className="mt-20 grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2 className="text-2xl font-semibold tracking-tight">
              What gets checked before a slot is confirmed
            </h2>
            <p className="mt-3 max-w-[62ch] text-sm leading-relaxed text-ink-2">
              The same checks run for the demo shop and for a real account.
              Nothing here is a screenshot of a promise.
            </p>
          </div>
          <div className="lg:col-span-8">
            <div className="divide-y divide-line border-t border-line">
              {CHECKS.map((check) => (
                <div key={check.title} className="py-5">
                  <h3 className="text-base font-semibold">{check.title}</h3>
                  <p className="mt-1.5 max-w-[65ch] text-sm leading-relaxed text-ink-2">
                    {check.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mt-20 border-t border-line pt-10">
          <h2 className="text-2xl font-semibold tracking-tight">Honest limits</h2>
          <div className="mt-4 grid gap-6 text-sm leading-relaxed text-ink-2 sm:grid-cols-3">
            <p className="max-w-[62ch]">
              Slotwise runs locally on SQLite. Unless Stripe test keys are set,
              deposit holds and refunds run in demo payment mode and are
              recorded locally.
            </p>
            <p className="max-w-[62ch]">
              Reminder emails are stored as scheduled records and marked sent
              by a local worker. No live email is sent in the demo setup.
            </p>
            <p className="max-w-[62ch]">
              Demo owner sign in is owner@demo.slotwise.app with password
              demo-barber-login. The shop, staff and bookings are fictional.
            </p>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-6 text-sm text-ink-2 sm:px-6">
          <div className="flex items-center gap-3">
            <Logo size={20} />
            <span className="font-semibold text-ink">Slotwise</span>
            <span>Fictional demo shop, stored in SQLite</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <Link href={`/b/${DEMO_BUSINESS_SLUG}`} className="hover:text-ink">
              Demo booking
            </Link>
            <Link href="/login" className="hover:text-ink">
              Owner sign in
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
