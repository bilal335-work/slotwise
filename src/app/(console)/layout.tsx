import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { getConsoleSnapshot } from "@/lib/console-snapshot";
import { DashboardShell } from "@/components/DashboardShell";

export const dynamic = "force-dynamic";

export default async function ConsoleLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  if (!user?.business) {
    redirect("/login");
  }

  const snapshot = await getConsoleSnapshot(user.business.id, user.name);
  if (!snapshot) {
    redirect("/login");
  }

  return <DashboardShell snapshot={snapshot}>{children}</DashboardShell>;
}
