import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { getPaymentModeInfo } from "@/lib/payments";
import { SettingsManagerClient } from "@/components/SettingsManagerClient";

export const dynamic = "force-dynamic";

export default async function DashboardSettingsPage() {
  const user = await getSessionUser();
  if (!user?.business) redirect("/login");
  const business = user.business;
  const paymentMode = getPaymentModeInfo();

  return (
    <div className="space-y-6">
      <div className="border-b border-line pb-5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-accent">
          Shop Rules
        </p>
        <h1 className="font-display mt-1 text-3xl tracking-tight text-ink">
          Business hours &amp; policy settings
        </h1>
      </div>

      <SettingsManagerClient
        initialSettings={{
          name: business.name,
          category: business.category,
          description: business.description,
          address: business.address,
          phone: business.phone,
          timezone: business.timezone,
          slotIntervalMinutes: business.slotIntervalMinutes,
          bufferMinutes: business.bufferMinutes,
          minNoticeMinutes: business.minNoticeMinutes,
          maxAdvanceDays: business.maxAdvanceDays,
          cancellationWindowHours: business.cancellationWindowHours,
        }}
        paymentModeLabel={paymentMode.label}
      />
    </div>
  );
}
