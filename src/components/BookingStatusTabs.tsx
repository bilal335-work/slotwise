"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";

export interface BookingStatusTab {
  key: string;
  label: string;
}

interface PillRect {
  left: number;
  right: number;
  top: number;
  height: number;
}

export function BookingStatusTabs({
  tabs,
  activeFilter,
}: {
  tabs: BookingStatusTab[];
  activeFilter: string;
}) {
  const [optimisticFilter, setOptimisticFilter] = useState(activeFilter);
  const [pill, setPill] = useState<PillRect | null>(null);
  const [direction, setDirection] = useState<"left" | "right" | "none">("none");

  const containerRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const prevLeftRef = useRef<number | null>(null);

  useEffect(() => {
    setOptimisticFilter(activeFilter);
  }, [activeFilter]);

  const measure = useCallback(
    (animate: boolean) => {
      const container = containerRef.current;
      const activeEl = tabRefs.current[optimisticFilter];
      if (!container || !activeEl) return;

      const left = activeEl.offsetLeft;
      const right = container.clientWidth - (activeEl.offsetLeft + activeEl.offsetWidth);
      const top = activeEl.offsetTop;
      const height = activeEl.offsetHeight;

      if (animate && prevLeftRef.current !== null && prevLeftRef.current !== left) {
        setDirection(left > prevLeftRef.current ? "right" : "left");
      } else {
        setDirection("none");
      }

      prevLeftRef.current = left;
      setPill({ left, right, top, height });
    },
    [optimisticFilter]
  );

  useLayoutEffect(() => {
    measure(true);
  }, [measure, tabs]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleResize = () => measure(false);
    window.addEventListener("resize", handleResize);

    if (typeof ResizeObserver === "undefined") {
      return () => window.removeEventListener("resize", handleResize);
    }

    const observer = new ResizeObserver(handleResize);
    observer.observe(container);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", handleResize);
    };
  }, [measure]);

  const pillTransition =
    direction === "right"
      ? "right 190ms cubic-bezier(0.22, 1, 0.36, 1) 0ms, left 240ms cubic-bezier(0.22, 1, 0.36, 1) 45ms, top 200ms cubic-bezier(0.22, 1, 0.36, 1), height 200ms cubic-bezier(0.22, 1, 0.36, 1)"
      : direction === "left"
        ? "left 190ms cubic-bezier(0.22, 1, 0.36, 1) 0ms, right 240ms cubic-bezier(0.22, 1, 0.36, 1) 45ms, top 200ms cubic-bezier(0.22, 1, 0.36, 1), height 200ms cubic-bezier(0.22, 1, 0.36, 1)"
        : "none";

  return (
    <div
      ref={containerRef}
      role="navigation"
      aria-label="Booking status filter"
      className="relative flex flex-wrap gap-1.5 rounded-[3px] border border-line bg-surface p-1"
    >
      {pill && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute z-10 rounded-[3px] bg-teal"
          style={{
            left: pill.left,
            right: pill.right,
            top: pill.top,
            height: pill.height,
            transition: pillTransition,
          }}
        />
      )}

      {tabs.map((tab) => {
        const active = tab.key === optimisticFilter;
        const href =
          tab.key === "ALL"
            ? "/dashboard/bookings"
            : `/dashboard/bookings?status=${tab.key}`;

        return (
          <Link
            key={tab.key}
            ref={(el) => {
              tabRefs.current[tab.key] = el;
            }}
            href={href}
            aria-current={active ? "page" : undefined}
            onClick={() => setOptimisticFilter(tab.key)}
            className={`relative z-20 inline-flex items-center gap-1.5 rounded-[3px] border px-3 py-1.5 text-xs transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
              active
                ? pill
                  ? "border-transparent bg-transparent font-semibold text-on-teal"
                  : "border-teal bg-teal font-semibold text-on-teal"
                : "border-transparent bg-transparent font-medium text-ink-2 hover:bg-surface-2 hover:text-ink"
            }`}
          >
            {active && (
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 shrink-0 rounded-full bg-accent"
              />
            )}
            <span className="relative z-20">{tab.label}</span>
          </Link>
        );
      })}
    </div>
  );
}
