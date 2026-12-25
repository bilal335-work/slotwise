import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock, MapPin, Phone, ShieldCheck } from "lucide-react";
import { prisma } from "@/lib/db";
import { DEMO_BUSINESS_SLUG, ensureDemoBusiness } from "@/lib/demo-seed";
import { todayDateInZone } from "@/lib/format";
import { getPaymentModeInfo } from "@/lib/payments";
import { BookingFlow } from "@/components/BookingFlow";
import { DemoLoginButton } from "@/components/DemoLoginButton";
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
    <div className="min-h-screen w-full bg-[#e8e6eb] p-2 text-[#16141f] sm:p-3 xl:p-4">
      <div className="min-h-[calc(100vh-16px)] w-full rounded-[26px] bg-[#f3f3f6] p-3 sm:min-h-[calc(100vh-24px)] sm:rounded-[30px] sm:p-4 xl:min-h-[calc(100vh-32px)] xl:px-5 xl:py-5">
      {/* Crisp Floating Pill Topbar */}
      <header className="flex items-center justify-between gap-4">
        <div className="flex h-[52px] items-center gap-3 rounded-full bg-white pl-2.5 pr-4">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <Logo size={32} />
              <span className="text-[15.5px] font-semibold tracking-[-0.02em] text-[#16141f]">
                Slotwise
              </span>
            </Link>
            <span className="hidden h-4 w-px bg-[#e8e5ec] sm:inline-block" aria-hidden="true" />
            <span className="hidden text-[13px] font-medium text-[#5c5969] sm:inline">
              {business.name}
            </span>
        </div>

        <div className="flex items-center gap-2.5">
            <Link
              href="/"
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-4 text-[13px] font-medium text-[#16141f] transition-all duration-300 ease-out hover:bg-[#faf0f4]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Home</span>
            </Link>
            {business.isDemo ? (
              <DemoLoginButton
                label="Owner Dashboard"
                className="inline-flex h-10 items-center justify-center rounded-full bg-[#3a1b2d] px-4 text-[13px] font-medium text-white transition-all duration-300 ease-out hover:bg-[#4e253d] disabled:opacity-60"
              />
            ) : (
              <Link
                href="/login"
                className="inline-flex h-10 items-center rounded-full bg-[#3a1b2d] px-4 text-[13px] font-medium text-white transition-all duration-300 ease-out hover:bg-[#4e253d]"
              >
                Owner sign in
              </Link>
            )}
        </div>
      </header>

      <main className="mt-5 w-full">
        {/* Rose-Plum Shop Banner */}
        <section className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-[#3a1b2d] via-[#53213e] to-[#7c2954] px-6 py-7 text-white sm:px-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(50% 80% at 92% 15%, rgba(227, 139, 179, 0.35) 0%, transparent 65%), radial-gradient(45% 80% at 8% 100%, rgba(173, 66, 120, 0.35) 0%, transparent 65%)",
            }}
          />
          <svg
            viewBox="0 0 1200 120"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-16 w-full opacity-20"
          >
            <path
              d="M0 64 C 240 120, 480 8, 760 72 C 960 118, 1100 40, 1200 56 L 1200 120 L 0 120 Z"
              fill="#ffffff"
            />
          </svg>

          <div className="relative z-10 flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-white/18 px-3 py-1 text-[11.5px] font-semibold backdrop-blur-sm">
                  {business.category}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11.5px] font-medium backdrop-blur-sm">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Instant confirmation
                </span>
              </div>

              <h1 className="mt-3.5 text-[30px] font-bold leading-tight tracking-tight sm:text-[38px]">
                {business.name}
              </h1>

              {business.description && (
                <p className="mt-2 max-w-[65ch] text-[14px] leading-relaxed text-white/85">
                  {business.description}
                </p>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] text-white/85">
                {business.address && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {business.address}
                  </span>
                )}
                {business.phone && (
                  <span className="inline-flex items-center gap-1.5 font-mono-num">
                    <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {business.phone}
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5 font-mono-num">
                  <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  {business.timezone}
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-white/25 bg-white/12 px-4 py-3 text-[12.5px] backdrop-blur-md">
              <p className="font-semibold text-white">Cancellation Policy</p>
              <p className="mt-0.5 text-white/85">
                Free reschedule or refund up to{" "}
                <strong className="font-mono-num">{business.cancellationWindowHours}h</strong>{" "}
                before start.
              </p>
            </div>
          </div>
        </section>

        {/* Booking Flow */}
        <div className="mt-6">
          {business.services.length === 0 || business.staff.length === 0 ? (
            <div className="rounded-xl border border-[#e5e9f2] bg-white p-8 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
              <h2 className="text-[18px] font-bold text-[#1e293b]">
                Online booking isn&apos;t open yet
              </h2>
              <p className="mt-2 text-[13.5px] text-[#64748b]">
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
        </div>
      </main>
      </div>
    </div>
  );
}
