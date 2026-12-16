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
import { Logo } from "@/components/Logo";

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
    <div className="min-h-screen bg-[#fbf9f6] text-[#241419]">
      {isDemo && (
        <div className="border-b border-[#e2d7cf] bg-[#f4efe8] px-4 py-2 text-center text-xs text-[#6f5f63] sm:px-6">
          <span className="font-semibold text-[#5c1a24]">Fictional Demo Account</span>
          {" · "}
          Numbers below come directly from stored sample and test bookings in SQLite.{" "}
          {paymentModeLabel} is active.
        </div>
      )}

      <header className="border-b border-[#e2d7cf] bg-[#ffffff]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex flex-wrap items-center gap-3 sm:gap-4">
            <Link href="/dashboard" className="flex items-center gap-2.5">
              <Logo size={24} />
              <span className="font-display text-lg font-extrabold tracking-tight text-[#241419]">
                Slotwise
              </span>
            </Link>
            <span className="hidden h-5 w-[1px] bg-[#e2d7cf] sm:inline-block" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-[#241419]">{businessName}</p>
              <p className="font-mono-num text-[11px] text-[#6f5f63]">
                {timezone} · {paymentModeLabel}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <span className="hidden text-[#6f5f63] md:inline">
              Signed in as {ownerName}
            </span>
            <Link
              href={`/b/${businessSlug}`}
              className="inline-flex items-center gap-1.5 rounded-sm border border-[#e2d7cf] bg-[#ffffff] px-3 py-1.5 font-medium text-[#241419] transition hover:bg-[#f4efe8]"
            >
              Public booking page
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-sm border border-[#e2d7cf] px-3 py-1.5 font-medium text-[#6f5f63] transition hover:bg-[#f4efe8] hover:text-[#241419]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </div>
        </div>

        <nav className="mx-auto flex max-w-7xl gap-5 overflow-x-auto border-t border-[#e2d7cf] px-4 sm:gap-7 sm:px-6">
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
                className={`inline-flex shrink-0 items-center gap-2 border-b-2 py-2.5 text-sm transition ${
                  active
                    ? "border-[#5c1a24] font-semibold text-[#241419]"
                    : "border-transparent font-medium text-[#6f5f63] hover:text-[#241419]"
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? "text-[#5c1a24]" : ""}`} />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
