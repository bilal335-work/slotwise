import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { ServicesManagerClient } from "@/components/ServicesManagerClient";

export const dynamic = "force-dynamic";

export default async function DashboardServicesPage() {
  const user = await getSessionUser();
  if (!user?.business) redirect("/login");

  const services = await prisma.service.findMany({
    where: { businessId: user.business.id },
    orderBy: { sortOrder: "asc" },
  });

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#a84225]">
          Catalog
        </p>
        <h1 className="font-display mt-1 text-3xl font-semibold">Services &amp; deposits</h1>
      </div>

      <ServicesManagerClient
        initialServices={services}
        currency={user.business.currency}
      />
    </div>
  );
}
