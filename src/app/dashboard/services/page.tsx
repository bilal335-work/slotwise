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
      <div className="border-b border-[#e2d7cf] pb-5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#5c1a24]">
          Catalog
        </p>
        <h1 className="font-display mt-1 text-3xl font-extrabold tracking-tight text-[#241419]">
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
