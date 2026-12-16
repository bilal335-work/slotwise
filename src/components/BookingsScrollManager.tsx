"use client";

import { useEffect } from "react";
import Link from "next/link";

const SCROLL_STORAGE_KEY = "slotwise:bookings-list-scroll-y";

export function BookingsScrollRestore() {
  useEffect(() => {
    try {
      const saved = window.sessionStorage.getItem(SCROLL_STORAGE_KEY);
      if (!saved) return;
      window.sessionStorage.removeItem(SCROLL_STORAGE_KEY);
      const y = Number(saved);
      if (Number.isFinite(y) && y >= 0) {
        window.scrollTo(0, y);
      }
    } catch {
      // Ignore storage errors in restricted environments.
    }
  }, []);

  return null;
}

export function BookingOpenLink({
  href,
  className,
  children,
}: {
  href: string;
  className?: string;
  children: React.ReactNode;
}) {
  function handleClick() {
    try {
      window.sessionStorage.setItem(SCROLL_STORAGE_KEY, String(window.scrollY));
    } catch {
      // Ignore storage errors in restricted environments.
    }
  }

  return (
    <Link href={href} onClick={handleClick} className={className}>
      {children}
    </Link>
  );
}
