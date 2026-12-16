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
        className={`flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-[3px] px-3 py-2 text-sm transition-colors duration-150 ${
          active
            ? "bg-on-teal font-bold text-teal"
            : "font-medium text-on-teal/75 hover:bg-teal-mid hover:text-on-teal"
        }`}
      >
        <Icon className={`h-4 w-4 shrink-0 ${active ? "text-accent" : ""}`} aria-hidden="true" />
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

      {/* Diary spine: deep teal rail on desktop, top bar on mobile. */}
      <aside className="bg-teal text-on-teal lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col">
        <div className="time-ruler-dark flex items-center justify-between gap-3 px-4 py-4 pr-6 sm:px-5 lg:block lg:px-5 lg:pr-8">
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <Logo size={26} />
            <span className="font-display text-xl tracking-tight">Slotwise</span>
          </Link>
          <div className="text-right lg:mt-5 lg:text-left">
            <p className="text-sm font-semibold leading-tight">{businessName}</p>
            <p className="font-mono-num mt-0.5 text-[11px] text-on-teal/70">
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
          <p className="font-mono-num text-[11px] uppercase tracking-[0.14em] text-on-teal/60">
            {paymentModeLabel}
          </p>
          <p className="mt-1 truncate text-xs text-on-teal/75">
            Signed in as {ownerName}
          </p>
          <div className="mt-3 flex flex-col gap-1.5">
            <Link
              href={`/b/${businessSlug}`}
              className="inline-flex items-center gap-1.5 rounded-[3px] border border-on-teal/30 px-3 py-2 text-xs font-semibold text-on-teal transition-colors duration-150 hover:bg-teal-mid"
            >
              Public booking page
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-[3px] px-3 py-2 text-left text-xs font-medium text-on-teal/75 transition-colors duration-150 hover:bg-teal-mid hover:text-on-teal"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Sign out
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-on-teal/15 px-4 py-2.5 lg:hidden">
          <span className="truncate text-xs text-on-teal/75">
            {ownerName} · {paymentModeLabel}
          </span>
          <span className="flex shrink-0 items-center gap-1.5">
            <Link
              href={`/b/${businessSlug}`}
              className="inline-flex items-center gap-1 rounded-[3px] border border-on-teal/30 px-2.5 py-1.5 text-xs font-semibold"
            >
              Booking page
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1 rounded-[3px] px-2.5 py-1.5 text-xs font-medium text-on-teal/80"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Sign out
            </button>
          </span>
        </div>
      </aside>

      <div className="min-w-0">
        {isDemo && (
          <div className="border-b border-line bg-surface-2 px-4 py-2 text-xs text-ink-2 sm:px-6">
            <span className="font-bold text-ink">Fictional demo account.</span>{" "}
            Numbers come from stored sample and test bookings in SQLite.{" "}
            {paymentModeLabel} is active, no real card is charged.
          </div>
        )}
        <main id="main" className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
