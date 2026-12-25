const BOOKING_STYLES: Record<string, { label: string; badge: string; dot: string }> = {
  CONFIRMED: {
    label: "Confirmed",
    badge: "bg-[#faf0f4] text-[#ad4278]",
    dot: "bg-[#ad4278]",
  },
  COMPLETED: {
    label: "Completed",
    badge: "bg-[#ecfdf5] text-[#209e54]",
    dot: "bg-[#209e54]",
  },
  CANCELLED: {
    label: "Cancelled",
    badge: "bg-[#fef2f2] text-[#dc2626]",
    dot: "bg-[#dc2626]",
  },
  NO_SHOW: {
    label: "No-show",
    badge: "bg-[#fffbeb] text-[#b45309]",
    dot: "bg-[#e8a50c]",
  },
};

export function BookingStatusBadge({ status }: { status: string }) {
  const style = BOOKING_STYLES[status] ?? {
    label: status,
    badge: "bg-[#f5f3f7] text-[#5c5969]",
    dot: "bg-[#8f8c9c]",
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[12px] font-medium ${style.badge}`}
    >
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${style.dot}`} aria-hidden="true" />
      {style.label}
    </span>
  );
}

const DEPOSIT_LABELS: Record<string, { label: string; cls: string }> = {
  HELD_DEMO: { label: "Deposit held", cls: "bg-[#faf0f4] text-[#ad4278]" },
  REFUNDED_DEMO: { label: "Refunded", cls: "bg-[#ecfdf5] text-[#209e54]" },
  FORFEITED_DEMO: { label: "Deposit kept", cls: "bg-[#fffbeb] text-[#b45309]" },
  HELD_STRIPE: { label: "Deposit held", cls: "bg-[#faf0f4] text-[#ad4278]" },
  REFUNDED_STRIPE: { label: "Refunded", cls: "bg-[#ecfdf5] text-[#209e54]" },
  FORFEITED_STRIPE: { label: "Deposit kept", cls: "bg-[#fffbeb] text-[#b45309]" },
  NONE: { label: "No deposit", cls: "bg-[#f5f3f7] text-[#5c5969]" },
};

export function DepositStatusBadge({ status }: { status: string }) {
  const info = DEPOSIT_LABELS[status] ?? {
    label: status,
    cls: "bg-[#f5f3f7] text-[#5c5969]",
  };
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11.5px] font-medium ${info.cls}`}
    >
      {info.label}
    </span>
  );
}
