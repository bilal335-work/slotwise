"use client";

import { useId } from "react";

export function Logo({
  size = 24,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  const rawId = useId();
  const id = `sw-logo-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 32 32"
      width={size}
      height={size}
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id={`${id}-bg`} x1="2" y1="2" x2="30" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#461f36" />
          <stop offset="55%" stopColor="#311526" />
          <stop offset="100%" stopColor="#1b0c16" />
        </linearGradient>
        <linearGradient id={`${id}-slot`} x1="6" y1="13.75" x2="20" y2="18.25" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f6b5d2" />
          <stop offset="100%" stopColor="#c7528c" />
        </linearGradient>
        <linearGradient id={`${id}-rim`} x1="0" y1="0" x2="0" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.04" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="8.5" fill={`url(#${id}-bg)`} />
      <rect x="0.75" y="0.75" width="30.5" height="30.5" rx="7.75" stroke={`url(#${id}-rim)`} strokeWidth="1.2" />
      <rect x="6" y="7" width="8" height="4.5" rx="2.25" fill="#ffffff" fillOpacity="0.28" />
      <rect x="16" y="7" width="10" height="4.5" rx="2.25" fill="#ffffff" fillOpacity="0.88" />
      <rect x="6" y="13.75" width="14" height="4.5" rx="2.25" fill={`url(#${id}-slot)`} />
      <circle cx="23.75" cy="16" r="2.25" fill="#ffffff" />
      <rect x="6" y="20.5" width="10" height="4.5" rx="2.25" fill="#ffffff" fillOpacity="0.88" />
      <rect x="18" y="20.5" width="8" height="4.5" rx="2.25" fill="#ffffff" fillOpacity="0.28" />
    </svg>
  );
}
