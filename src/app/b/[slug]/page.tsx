import Link from "next/link";
import { notFound } from "next/navigation";
import { MapPin, Phone } from "lucide-react";
import { prisma } from "@/lib/db";
import { DEMO_BUSINESS_SLUG, ensureDemoBusiness } from "@/lib/demo-seed";
import { todayDateInZone } from "@/lib/format";
import { getPaymentModeInfo } from "@/lib/payments";
import { BookingFlow } from "@/components/BookingFlow";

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
    <div className="min-h-screen bg-[#faf6ef] text-[#1c1917]">
      {business.isDemo && (
        <div className="border-b border-[#ddd5c7] bg-[#f2ece1] px-6 py-2.5 text-center text-xs text-[#57534e]">
          <span className="font-semibold text-[#a84225]">Fictional Demo Business</span>
          {" · "}
          Payments run in {paymentMode.label}. No real card is charged and emails are
          logged locally.
        </div>
      )}

      <header className="border-b border-[#ddd5c7] bg-[#fffdf9]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#a84225]">
              {business.category}
            </p>
            <h1 className="font-display mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">
              {business.name}
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-[#57534e]">{business.description}</p>
            <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-[#57534e]">
              {business.address && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-[#a84225]" />
                  {business.address}
                </span>
              )}
              {business.phone && (
                <span className="inline-flex items-center gap-1.5 font-mono-num">
                  <Phone className="h-3.5 w-3.5 text-[#a84225]" />
                  {business.phone}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <Link
              href="/"
              className="rounded-md border border-[#ddd5c7] px-3 py-2 font-medium text-[#57534e] transition hover:text-[#1c1917]"
            >
              About Slotwise
            </Link>
            <Link
              href="/login"
              className="rounded-md bg-[#1c1917] px-3.5 py-2 font-medium text-[#faf6ef] transition hover:bg-[#332e2a]"
            >
              Owner login
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-10">
        {business.services.length === 0 || business.staff.length === 0 ? (
          <div className="rounded-lg border border-[#ddd5c7] bg-[#fffdf9] p-8 text-center">
            <h2 className="font-display text-xl font-semibold">
              Online booking isn&apos;t open yet
            </h2>
            <p className="mt-2 text-sm text-[#57534e]">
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
