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
      <header>
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-lg text-xs text-ink-2 transition hover:text-ink"
            >
              <Logo size={18} />
              <span className="">
                Booked with Slotwise
              </span>
            </Link>

            <div className="flex items-center gap-2.5 text-xs">
              <Link
                href="/"
                className="rounded-lg border border-line bg-surface px-3 py-1.5 font-medium text-ink-2 transition hover:bg-surface-2 hover:text-ink"
              >
                About Slotwise
              </Link>
              <Link
                href="/login"
                className="rounded-lg border border-line bg-surface px-3 py-1.5 font-medium text-ink-2 transition hover:bg-surface-2 hover:text-ink"
              >
                Owner sign in
              </Link>
            </div>
          </div>

          <div className="mt-6">
            <p className="text-[13px] font-medium text-ink-2">{business.category}</p>
            <h1 className="mt-2 text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl">
              {business.name}
            </h1>
            {business.description && (
              <p className="mt-3 max-w-[65ch] text-sm leading-relaxed text-ink-2">
                {business.description}
              </p>
            )}
            <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-ink-2">
              {business.address && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  {business.address}
                </span>
              )}
              {business.phone && (
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                  {business.phone}
                </span>
              )}
            </div>
            {business.isDemo && (
              <p className="mt-4 text-[13px] text-ink-2">
                Fictional demo shop. Payments run in {paymentMode.label}, no real
                card is charged and reminder emails are recorded locally.
              </p>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        {business.services.length === 0 || business.staff.length === 0 ? (
          <div className="rounded-lg bg-surface p-8">
            <h2 className="text-xl font-semibold">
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
