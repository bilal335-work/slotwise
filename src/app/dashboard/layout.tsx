import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { getPaymentModeInfo } from "@/lib/payments";
import { DashboardShell } from "@/components/DashboardShell";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  if (!user?.business) {
    redirect("/login");
  }

  const paymentMode = getPaymentModeInfo();

  return (
    <DashboardShell
      businessName={user.business.name}
      businessSlug={user.business.slug}
      timezone={user.business.timezone}
      isDemo={user.business.isDemo}
      paymentModeLabel={paymentMode.label}
      ownerName={user.name}
    >
      {children}
    </DashboardShell>
  );
}
