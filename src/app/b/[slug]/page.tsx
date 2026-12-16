import Link from "next/link";
import { notFound } from "next/navigation";
import { MapPin, Phone } from "lucide-react";
import { prisma } from "@/lib/db";
import { DEMO_BUSINESS_SLUG, ensureDemoBusiness } from "@/lib/demo-seed";
import { todayDateInZone } from "@/lib/format";
import { getPaymentModeInfo } from "@/lib/payments";
import { BookingFlow } from "@/components/BookingFlow";
import { Logo } from "@/components/Logo";

export const dynamic = "force-dynamic";

export default async function PublicBusinessBookingPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  if (slug === DEMO_BUSINESS_SLUG) {
    await ensureDemoBusiness();
  }

  const business = await prisma.business.findUnique({
    where: { slug },
    include: {
      services: {
        where: { isActive: true },
        orderBy: { sortOrder: "asc" },
      },
      staff: {
        where: { isActive: true },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!business) {
    notFound();
  }

  const initialDate = todayDateInZone(business.timezone);
  const paymentMode = getPaymentModeInfo();

  return (
    <div className="min-h-screen bg-paper text-ink">
      {business.isDemo && (
        <div className="border-b border-line bg-surface-2 px-4 py-2.5 text-center text-xs text-ink-2 sm:px-6">
          <span className="font-mono-num font-semibold uppercase tracking-wider text-ink">
            Fictional Demo Business
          </span>
          {" · "}
          Payments run in {paymentMode.label}. No real card is charged and emails are
          logged locally.
        </div>
      )}

      <header className="border-b border-line bg-surface">
        <div className="h-1 w-full bg-teal" aria-hidden="true" />
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-[3px] text-xs text-ink-2 transition hover:text-ink"
            >
              <Logo size={18} />
              <span className="font-mono-num uppercase tracking-[0.12em]">
                Booked with Slotwise
              </span>
            </Link>

            <div className="flex items-center gap-2.5 text-xs">
              <Link
                href="/"
                className="rounded-[3px] border border-line bg-surface px-3 py-1.5 font-medium text-ink-2 transition hover:bg-surface-2 hover:text-ink"
              >
                About Slotwise
              </Link>
              <Link
                href="/login"
                className="rounded-[3px] border border-ink bg-teal px-3.5 py-1.5 font-medium text-on-teal transition hover:bg-teal-mid"
              >
                Owner login
              </Link>
            </div>
          </div>

          <div className="mt-6">
            <div className="flex items-center gap-2">
              <span className="h-[1px] w-6 bg-accent" aria-hidden="true" />
              <p className="font-mono-num text-[11px] font-medium uppercase tracking-[0.16em] text-ink-2">
                {business.category}
              </p>
            </div>
            <h1 className="font-display mt-2 text-4xl leading-[1.04] tracking-[-0.03em] text-ink sm:text-5xl">
              {business.name}
            </h1>
            {business.description && (
              <p className="mt-3 max-w-[65ch] text-sm leading-relaxed text-ink-2">
                {business.description}
              </p>
            )}
            <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 font-mono-num text-xs text-ink-2">
              {business.address && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                  {business.address}
                </span>
              )}
              {business.phone && (
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 text-ink" aria-hidden="true" />
                  {business.phone}
                </span>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        {business.services.length === 0 || business.staff.length === 0 ? (
          <div className="rounded-[6px] border border-line bg-surface p-8 text-center">
            <h2 className="font-display text-xl text-ink">
              Online booking isn&apos;t open yet
            </h2>
            <p className="mt-2 text-sm text-ink-2">
              This shop hasn&apos;t added active services and staff hours yet.
            </p>
          </div>
        ) : (
          <BookingFlow
            business={business}
            services={business.services}
            staff={business.staff}
            initialDate={initialDate}
            paymentModeLabel={paymentMode.label}
            stripeEnabled={paymentMode.stripeEnabled}
          />
        )}
      </main>
    </div>
  );
}
