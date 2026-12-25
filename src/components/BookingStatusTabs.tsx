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
  onSelectFilter,
}: {
  tabs: BookingStatusTab[];
  activeFilter: string;
  onSelectFilter?: (key: string) => void;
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
      ? "right 200ms cubic-bezier(0.22, 1, 0.36, 1) 0ms, left 260ms cubic-bezier(0.22, 1, 0.36, 1) 45ms, top 220ms cubic-bezier(0.22, 1, 0.36, 1), height 220ms cubic-bezier(0.22, 1, 0.36, 1)"
      : direction === "left"
        ? "left 200ms cubic-bezier(0.22, 1, 0.36, 1) 0ms, right 260ms cubic-bezier(0.22, 1, 0.36, 1) 45ms, top 220ms cubic-bezier(0.22, 1, 0.36, 1), height 220ms cubic-bezier(0.22, 1, 0.36, 1)"
        : "none";

  return (
    <div
      ref={containerRef}
      role="navigation"
      aria-label="Booking status filter"
      className="relative flex flex-wrap gap-1 rounded-full bg-[#f5f3f7] p-1"
    >
      {pill && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute z-10 rounded-full bg-[#3a1b2d]"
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
            onClick={(e) => {
              setOptimisticFilter(tab.key);
              if (onSelectFilter) {
                e.preventDefault();
                onSelectFilter(tab.key);
              }
            }}
            className={`relative z-20 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12.5px] transition-all duration-300 ease-out ${
              active
                ? pill
                  ? "font-medium text-white"
                  : "bg-[#3a1b2d] font-medium text-white"
                : "font-medium text-[#5c5969] hover:text-[#16141f]"
            }`}
          >
            <span className="relative z-20">{tab.label}</span>
          </Link>
        );
      })}
    </div>
  );
}
