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

  const navLink = (item: (typeof NAV_ITEMS)[number]) => {
    const Icon = item.icon;
    const active =
      item.href === "/dashboard"
        ? pathname === "/dashboard"
        : pathname.startsWith(item.href);
    return (
      <Link
        key={item.href}
        href={item.href}
        aria-current={active ? "page" : undefined}
        className={`flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-lg px-3 py-2 text-sm transition-colors duration-150 ${
          active
            ? "bg-surface font-semibold text-ink"
            : "font-medium text-ink-2 hover:bg-surface/70 hover:text-ink"
        }`}
      >
        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
        {item.label}
        {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />}
      </Link>
    );
  };

  return (
    <div className="min-h-screen bg-paper text-ink lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      <a href="#main" className="skip-link">
        Skip to content
      </a>

      <aside className="bg-surface-2/60 text-ink lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:border-r lg:border-line">
        <div className="flex items-center justify-between gap-3 px-4 py-4 sm:px-5 lg:block lg:px-5">
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <Logo size={26} />
            <span className="text-lg font-semibold tracking-tight">Slotwise</span>
          </Link>
          <div className="text-right lg:mt-5 lg:text-left">
            <p className="text-sm font-semibold leading-tight">{businessName}</p>
            <p className="mt-0.5 text-[13px] text-ink-2">
              {timezone}
            </p>
          </div>
        </div>

        <nav
          aria-label="Dashboard"
          className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:overflow-visible lg:px-3 lg:pb-0"
        >
          {NAV_ITEMS.map(navLink)}
        </nav>

        <div className="mt-auto hidden px-5 pb-5 pt-6 lg:block">
          <p className="text-[13px] text-ink-2">
            {paymentModeLabel}
          </p>
          <p className="mt-1 truncate text-[13px] text-ink-2">
            Signed in as {ownerName}
          </p>
          <div className="mt-3 flex flex-col gap-1.5">
            <Link
              href={`/b/${businessSlug}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-2 text-sm font-medium text-ink transition-colors duration-150 hover:bg-surface-2"
            >
              Public booking page
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-ink-2 transition-colors duration-150 hover:bg-surface/70 hover:text-ink"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Sign out
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-line px-4 py-2.5 lg:hidden">
          <span className="truncate text-[13px] text-ink-2">
            {ownerName}<span className="hidden sm:inline"> · {paymentModeLabel}</span>
          </span>
          <span className="flex shrink-0 items-center gap-1.5">
            <Link
              href={`/b/${businessSlug}`}
              className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[13px] font-medium"
            >
              Booking page
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[13px] font-medium text-ink-2"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Sign out
            </button>
          </span>
        </div>
      </aside>

      <div className="min-w-0">
        <main id="main" className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
          {isDemo && (
            <p className="mb-6 text-[13px] text-ink-2">
              Fictional demo account. Numbers come from stored sample bookings.{" "}
              {paymentModeLabel}, no real card is charged.
            </p>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
