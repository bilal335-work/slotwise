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
      className="relative flex flex-wrap gap-1.5"
    >
      {pill && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute z-10 rounded-sm bg-[#5c1a24]"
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
            className={`relative z-20 rounded-sm border px-3 py-1.5 text-xs font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5c1a24] ${
              active
                ? pill
                  ? "border-transparent bg-transparent text-[#fbf9f6]"
                  : "border-[#5c1a24] bg-[#5c1a24] text-[#fbf9f6]"
                : "border-[#e2d7cf] bg-transparent text-[#6f5f63] hover:bg-[#ffffff] hover:text-[#241419]"
            }`}
          >
            <span className="relative z-20">{tab.label}</span>
          </Link>
        );
      })}
    </div>
  );
}
