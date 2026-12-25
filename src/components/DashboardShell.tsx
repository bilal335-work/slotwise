"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  Calendar,
  ExternalLink,
  Home,
  LayoutGrid,
  ListChecks,
  LogOut,
  Menu,
  Plus,
  Scissors,
  Settings,
  Store,
  Users,
  X,
} from "lucide-react";
import { Logo } from "@/components/Logo";
import type { ConsoleSnapshot } from "@/lib/console-snapshot";
import {
  ConsoleTabsClient,
  type ConsoleTabId,
} from "@/components/console/ConsoleTabsClient";

const NAV_ITEMS: Array<{
  id: ConsoleTabId;
  href: string;
  label: string;
  pageTitle: string;
  subtitle: string;
  icon: typeof LayoutGrid;
}> = [
  {
    id: "overview",
    href: "/dashboard",
    label: "Overview",
    pageTitle: "",
    subtitle: "Stay on top of today's bookings, held deposits, and staff schedules.",
    icon: LayoutGrid,
  },
  {
    id: "calendar",
    href: "/dashboard/calendar",
    label: "Calendar",
    pageTitle: "Staff Calendar",
    subtitle: "Side-by-side daily schedule with shifts, breaks, and days off.",
    icon: Calendar,
  },
  {
    id: "bookings",
    href: "/dashboard/bookings",
    label: "Bookings",
    pageTitle: "Bookings",
    subtitle: "Filter appointments, inspect deposits, and manage customer visits.",
    icon: ListChecks,
  },
  {
    id: "services",
    href: "/dashboard/services",
    label: "Services",
    pageTitle: "Services & Deposits",
    subtitle: "Configure durations, pricing, deposit holds, and booking visibility.",
    icon: Scissors,
  },
  {
    id: "staff",
    href: "/dashboard/staff",
    label: "Staff",
    pageTitle: "Staff Schedules",
    subtitle: "Manage team members, weekly hours, daily breaks, and days off.",
    icon: Users,
  },
  {
    id: "settings",
    href: "/dashboard/settings",
    label: "Settings",
    pageTitle: "Shop Settings",
    subtitle: "Business profile, IANA timezone, buffers, and cancellation policy.",
    icon: Settings,
  },
];

function pathToTabId(path: string): ConsoleTabId | null {
  const clean = path.split("?")[0].replace(/\/+$/, "") || "/dashboard";
  const exact = NAV_ITEMS.find((item) => item.href === clean);
  return exact ? exact.id : null;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "SW";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function DashboardShell({
  snapshot,
  children,
}: {
  snapshot: ConsoleSnapshot;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [activePath, setActivePath] = useState<string>(pathname);
  const [mobileOpen, setMobileOpen] = useState(false);

  // Sync when Next.js navigates (e.g. entering/leaving booking detail pages)
  useEffect(() => {
    setActivePath(pathname);
    setMobileOpen(false);
  }, [pathname]);

  // Keep browser Back/Forward in sync for instant pushState tab switches
  useEffect(() => {
    function onPopState() {
      setActivePath(window.location.pathname);
    }
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const currentTabId = pathToTabId(activePath);
  const isDetailView = currentTabId === null;

  const navigateTab = useCallback(
    (href: string, e?: React.MouseEvent) => {
      const targetTab = pathToTabId(href);
      if (!targetTab) return;

      setMobileOpen(false);

      // If we are already inside one of the 6 primary tabs, switch on frame 0 with 0ms latency!
      if (!isDetailView) {
        if (e) e.preventDefault();
        if (activePath !== href) {
          setActivePath(href);
          if (typeof window !== "undefined") {
            window.history.pushState(null, "", href);
            if (window.scrollY > 120) {
              window.scrollTo({ top: 0, behavior: "smooth" });
            }
          }
        }
        return;
      }

      // Leaving a detail page (/dashboard/bookings/[id]) back into a main tab
      setActivePath(href);
    },
    [isDetailView, activePath]
  );

  const activeNav =
    NAV_ITEMS.find((item) =>
      item.href === "/dashboard"
        ? activePath === "/dashboard"
        : activePath.startsWith(item.href)
    ) ?? NAV_ITEMS[0];

  const { business, ownerName, pendingReminders, todayBadge } = snapshot;
  const firstName = ownerName.trim().split(/\s+/)[0] || "Owner";
  const headingText = isDetailView
    ? "Booking Detail"
    : activeNav.href === "/dashboard"
      ? `Welcome back, ${firstName}`
      : activeNav.pageTitle;

  const subtitleText = isDetailView
    ? `${business.name} · ${business.timezone}`
    : activeNav.subtitle;

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.assign("/login");
  }

  return (
    <div className="min-h-screen w-full bg-[#e8e6eb] p-2 text-[#16141f] sm:p-3 xl:p-4">
      <a href="#main" className="skip-link">
        Skip to content
      </a>

      {/* Finexy-structured Rounded App Shell (full fluid width) */}
      <div className="min-h-[calc(100vh-16px)] w-full rounded-[26px] bg-[#f3f3f6] p-3 sm:min-h-[calc(100vh-24px)] sm:rounded-[30px] sm:p-4 xl:min-h-[calc(100vh-32px)] xl:px-5 xl:py-5">
        {/* Top Floating Pill Header (52px height) */}
        <header className="flex items-center justify-between gap-3">
          {/* Left: Brand Pill */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              className="inline-flex h-[52px] w-[52px] items-center justify-center rounded-full bg-white text-[#16141f] transition-all duration-300 ease-out hover:bg-[#faf0f4] lg:hidden"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>

            <Link
              href="/dashboard"
              onClick={(e) => navigateTab("/dashboard", e)}
              className="inline-flex h-[52px] items-center gap-2.5 rounded-full bg-white pl-2.5 pr-4 transition-all duration-300 ease-out hover:bg-[#faf8fb]"
            >
              <Logo size={32} />
              <span className="text-[15.5px] font-semibold tracking-[-0.02em] text-[#16141f]">
                Slotwise
              </span>
            </Link>
          </div>

          {/* Center: Floating Pill Nav Bar */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-1 rounded-full bg-white p-1.5 lg:flex"
          >
            {NAV_ITEMS.map((item) => {
              const active =
                item.href === "/dashboard"
                  ? activePath === "/dashboard"
                  : activePath.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={(e) => navigateTab(item.href, e)}
                  aria-current={active ? "page" : undefined}
                  className={`rounded-full px-4 py-2 text-[13.5px] font-medium transition-all duration-200 ease-out ${
                    active
                      ? "bg-[#3a1b2d] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]"
                      : "text-[#5c5969] hover:bg-[#f5f3f7] hover:text-[#16141f]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right: Quick Action Icon Pill + Profile Pill */}
          <div className="flex items-center gap-2.5">
            <div className="hidden h-[52px] items-center gap-1 rounded-full bg-white px-2 sm:flex">
              <Link
                href="/"
                title="Landing page"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#16141f] transition-all duration-300 ease-out hover:bg-[#f5f3f7]"
              >
                <Home className="h-[17px] w-[17px]" strokeWidth={1.85} aria-hidden="true" />
              </Link>
              <Link
                href="/dashboard"
                onClick={(e) => navigateTab("/dashboard", e)}
                title={`${pendingReminders} pending reminder(s)`}
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-full text-[#16141f] transition-all duration-300 ease-out hover:bg-[#f5f3f7]"
              >
                <Bell className="h-[17px] w-[17px]" strokeWidth={1.85} aria-hidden="true" />
                {pendingReminders > 0 && (
                  <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#ad4278] ring-2 ring-white" />
                )}
              </Link>
              <Link
                href={`/b/${business.slug}`}
                title="Open public booking page"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#16141f] transition-all duration-300 ease-out hover:bg-[#f5f3f7]"
              >
                <ExternalLink
                  className="h-[17px] w-[17px]"
                  strokeWidth={1.85}
                  aria-hidden="true"
                />
              </Link>
            </div>

            <div className="flex h-[52px] items-center gap-2.5 rounded-full bg-white py-1.5 pl-1.5 pr-3.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#c7528c] to-[#3a1b2d] text-[12px] font-bold text-white">
                {getInitials(ownerName)}
              </div>
              <div className="hidden text-left md:block">
                <p className="max-w-[140px] truncate text-[13px] font-semibold leading-tight text-[#16141f]">
                  {ownerName}
                </p>
                <p className="max-w-[140px] truncate text-[11px] text-[#5c5969]">
                  {business.name}
                </p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                title="Sign out"
                aria-label="Sign out"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#5c5969] transition-all duration-300 ease-out hover:bg-[#faf0f4] hover:text-[#ad4278]"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </header>

        {/* Mobile Nav Drawer */}
        {mobileOpen && (
          <nav
            aria-label="Mobile navigation"
            className="mt-3 grid grid-cols-2 gap-1.5 rounded-[22px] bg-white p-3 lg:hidden"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/dashboard"
                  ? activePath === "/dashboard"
                  : activePath.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={(e) => navigateTab(item.href, e)}
                  className={`flex items-center gap-2.5 rounded-[14px] px-3 py-2.5 text-[13.5px] font-medium transition-all duration-200 ease-out ${
                    active
                      ? "bg-[#3a1b2d] text-white"
                      : "bg-[#f5f3f7] text-[#16141f] hover:bg-[#faf0f4]"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        )}

        {/* Body: Left 48px Vertical Icon Rail + Fluid Main Stage */}
        <div className="mt-4 flex items-start gap-5 xl:mt-5">
          {/* Left Narrow Vertical Icon Rail */}
          <aside
            aria-label="Quick navigation rail"
            className="sticky top-5 hidden h-[calc(100vh-146px)] min-h-[520px] w-12 shrink-0 flex-col items-center justify-between lg:flex"
          >
            {/* Top Quick Action Pill */}
            <div className="flex flex-col items-center gap-1 rounded-full bg-white p-1">
              <Link
                href={`/b/${business.slug}`}
                title="Book a walk-in"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#ad4278] text-white transition-all duration-300 ease-out hover:bg-[#8f3262]"
              >
                <Plus className="h-[18px] w-[18px]" aria-hidden="true" />
              </Link>
              <Link
                href={`/b/${business.slug}`}
                title="Public booking storefront"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#5c5969] transition-all duration-300 ease-out hover:bg-[#f5f3f7] hover:text-[#16141f]"
              >
                <Store className="h-[17px] w-[17px]" strokeWidth={1.8} aria-hidden="true" />
              </Link>
            </div>

            {/* Middle Primary Route Icon Pill */}
            <div className="flex flex-col items-center gap-1.5 rounded-full bg-white p-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === "/dashboard"
                    ? activePath === "/dashboard"
                    : activePath.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={item.label}
                    aria-label={item.label}
                    onClick={(e) => navigateTab(item.href, e)}
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-full transition-all duration-200 ease-out ${
                      active
                        ? "bg-[#3a1b2d] text-white"
                        : "text-[#5c5969] hover:bg-[#f5f3f7] hover:text-[#16141f]"
                    }`}
                  >
                    <Icon className="h-[18px] w-[18px]" strokeWidth={1.85} aria-hidden="true" />
                  </Link>
                );
              })}
            </div>

            {/* Bottom Utility Pill */}
            <div className="flex flex-col items-center gap-1.5 rounded-full bg-white p-1">
              <Link
                href="/"
                title="Landing page"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#5c5969] transition-all duration-300 ease-out hover:bg-[#f5f3f7] hover:text-[#16141f]"
              >
                <Home className="h-[17px] w-[17px]" strokeWidth={1.85} aria-hidden="true" />
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                title="Sign out"
                aria-label="Sign out"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#5c5969] transition-all duration-300 ease-out hover:bg-[#faf0f4] hover:text-[#ad4278]"
              >
                <LogOut className="h-[17px] w-[17px]" strokeWidth={1.85} aria-hidden="true" />
              </button>
            </div>
          </aside>

          {/* Main Fluid Workspace */}
          <main id="main" className="min-w-0 flex-1">
            {/* Page Greeting / Title Row */}
            <div className="mb-5 flex flex-wrap items-end justify-between gap-4 xl:mb-6">
              <div key={activeNav.id + (isDetailView ? "-detail" : "")} className="console-dissolve">
                <h1 className="text-[28px] font-medium leading-[1.1] tracking-[-0.025em] text-[#16141f] sm:text-[34px]">
                  {headingText}
                </h1>
                <p className="mt-1.5 text-[14px] text-[#5c5969]">{subtitleText}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex h-10 items-center rounded-[14px] bg-white px-3.5 font-mono-num text-[12px] font-medium text-[#5c5969]">
                  {todayBadge}
                </span>
                <Link
                  href={`/b/${business.slug}`}
                  className="inline-flex h-10 items-center gap-1.5 rounded-[14px] bg-[#3a1b2d] px-4 text-[13.5px] font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] transition-all duration-300 ease-out hover:bg-[#4e253d]"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Book walk-in
                </Link>
              </div>
            </div>

            {/* 0ms Instant Dissolve Console Tabs OR Detail Route */}
            {currentTabId ? (
              <ConsoleTabsClient
                snapshot={snapshot}
                activeTab={currentTabId}
                onNavigateTab={(href) => navigateTab(href)}
              />
            ) : (
              <div key={pathname} className="console-dissolve">
                {children}
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
