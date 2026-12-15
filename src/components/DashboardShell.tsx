"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Calendar,
  Clock,
  ExternalLink,
  ListChecks,
  LogOut,
  Scissors,
  Settings,
  Users,
} from "lucide-react";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Today", icon: Clock },
  { href: "/dashboard/calendar", label: "Calendar", icon: Calendar },
  { href: "/dashboard/bookings", label: "Bookings", icon: ListChecks },
  { href: "/dashboard/services", label: "Services", icon: Scissors },
  { href: "/dashboard/staff", label: "Staff", icon: Users },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

export function DashboardShell({
  businessName,
  businessSlug,
  timezone,
  isDemo,
  paymentModeLabel,
  ownerName,
  children,
}: {
  businessName: string;
  businessSlug: string;
  timezone: string;
  isDemo: boolean;
  paymentModeLabel: string;
  ownerName: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-[#faf6ef] text-[#1c1917]">
      {isDemo && (
        <div className="border-b border-[#ddd5c7] bg-[#f2ece1] px-6 py-2 text-center text-xs text-[#57534e]">
          <span className="font-semibold text-[#a84225]">Fictional Demo Account</span>
          {" · "}
          Numbers below come directly from stored sample and test bookings in SQLite.{" "}
          {paymentModeLabel} is active.
        </div>
      )}

      <header className="border-b border-[#ddd5c7] bg-[#fffdf9]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-4">
            <Link href="/dashboard" className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-sm bg-[#a84225]" aria-hidden="true" />
              <span className="font-display text-lg font-semibold">Slotwise</span>
            </Link>
            <span className="text-[#ddd5c7]">|</span>
            <div>
              <p className="text-sm font-semibold">{businessName}</p>
              <p className="font-mono-num text-[11px] text-[#57534e]">
                {timezone} · {paymentModeLabel}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="text-[#57534e]">Signed in as {ownerName}</span>
            <Link
              href={`/b/${businessSlug}`}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#ddd5c7] bg-[#fffdf9] px-3 py-1.5 font-medium text-[#1c1917] transition hover:bg-[#f2ece1]"
            >
              Public booking page
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#ddd5c7] px-3 py-1.5 font-medium text-[#57534e] transition hover:bg-[#f2ece1] hover:text-[#1c1917]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </div>
        </div>

        <nav className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-6 pb-2">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/dashboard"
                ? pathname === "/dashboard"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition ${
                  active
                    ? "bg-[#1c1917] text-[#faf6ef]"
                    : "text-[#57534e] hover:bg-[#f2ece1] hover:text-[#1c1917]"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-8">{children}</main>
    </div>
  );
}
