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
        <h1 className="mt-1 text-3xl tracking-tight text-ink">
          Services &amp; deposits
        </h1>
      </div>

      <ServicesManagerClient
        initialServices={services}
        currency={user.business.currency}
      />
    </div>
  );
}
