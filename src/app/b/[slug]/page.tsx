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
    <div className="min-h-screen bg-[#fbf9f6] text-[#241419]">
      {business.isDemo && (
        <div className="border-b border-[#e2d7cf] bg-[#f4efe8] px-4 py-2.5 text-center text-xs text-[#6f5f63] sm:px-6">
          <span className="font-semibold text-[#5c1a24]">Fictional Demo Business</span>
          {" · "}
          Payments run in {paymentMode.label}. No real card is charged and emails are
          logged locally.
        </div>
      )}

      <header className="border-t-[6px] border-t-[#5c1a24] bg-[#ffffff]">
        <div className="h-[1px] w-full bg-[#b08a3c]" aria-hidden="true" />
        <div className="border-b border-[#e2d7cf]">
          <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e2d7cf] pb-4">
              <Link
                href="/"
                className="inline-flex items-center gap-2 text-xs text-[#6f5f63] transition hover:text-[#241419]"
              >
                <Logo size={16} />
                <span className="font-mono-num uppercase tracking-[0.12em]">
                  Booked with Slotwise
                </span>
              </Link>

              <div className="flex items-center gap-2.5 text-xs">
                <Link
                  href="/"
                  className="rounded-sm border border-[#e2d7cf] bg-[#ffffff] px-3 py-1.5 font-medium text-[#6f5f63] transition hover:text-[#241419]"
                >
                  About Slotwise
                </Link>
                <Link
                  href="/login"
                  className="rounded-sm bg-[#241419] px-3.5 py-1.5 font-medium text-[#fbf9f6] transition hover:bg-[#5c1a24]"
                >
                  Owner login
                </Link>
              </div>
            </div>

            <div className="mt-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#5c1a24]">
                {business.category}
              </p>
              <h1 className="font-display mt-1.5 text-4xl font-extrabold leading-[1.02] tracking-[-0.03em] text-[#241419] sm:text-5xl">
                {business.name}
              </h1>
              {business.description && (
                <p className="mt-2.5 max-w-[68ch] text-sm leading-relaxed text-[#6f5f63]">
                  {business.description}
                </p>
              )}
              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 font-mono-num text-xs text-[#6f5f63]">
                {business.address && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-[#5c1a24]" />
                    {business.address}
                  </span>
                )}
                {business.phone && (
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 text-[#5c1a24]" />
                    {business.phone}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        {business.services.length === 0 || business.staff.length === 0 ? (
          <div className="rounded-sm border border-[#e2d7cf] bg-[#ffffff] p-8 text-center">
            <h2 className="font-display text-xl font-bold text-[#241419]">
              Online booking isn&apos;t open yet
            </h2>
            <p className="mt-2 text-sm text-[#6f5f63]">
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
