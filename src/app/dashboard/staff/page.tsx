import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { StaffManagerClient } from "@/components/StaffManagerClient";

export const dynamic = "force-dynamic";

export default async function DashboardStaffPage() {
  const user = await getSessionUser();
  if (!user?.business) redirect("/login");

  const staff = await prisma.staffMember.findMany({
    where: { businessId: user.business.id },
    orderBy: { createdAt: "asc" },
    include: {
      workingHours: { orderBy: { dayOfWeek: "asc" } },
      breaks: true,
      daysOff: { orderBy: { date: "asc" } },
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#a84225]">
          Team &amp; Schedules
        </p>
        <h1 className="font-display mt-1 text-3xl font-semibold">
          Staff hours, breaks &amp; days off
        </h1>
      </div>

      <StaffManagerClient initialStaff={staff} />
    </div>
  );
}
