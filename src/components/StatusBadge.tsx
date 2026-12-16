const BOOKING_LABELS: Record<string, string> = {
  CONFIRMED: "Confirmed",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
  NO_SHOW: "No-show",
};

const BOOKING_DOTS: Record<string, string> = {
  CONFIRMED: "bg-success",
  COMPLETED: "bg-ink-2",
  CANCELLED: "bg-danger",
  NO_SHOW: "bg-warning",
};

export function BookingStatusBadge({ status }: { status: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[13px] font-medium text-ink-2">
      <span
        className={`h-1.5 w-1.5 shrink-0 rounded-full ${BOOKING_DOTS[status] ?? "bg-ink-2"}`}
        aria-hidden="true"
      />
      {BOOKING_LABELS[status] ?? status}
    </span>
  );
}

const DEPOSIT_LABELS: Record<string, string> = {
  HELD_DEMO: "Deposit held (demo)",
  REFUNDED_DEMO: "Deposit refunded (demo)",
  FORFEITED_DEMO: "Deposit kept (demo)",
  HELD_STRIPE: "Deposit held",
  REFUNDED_STRIPE: "Deposit refunded",
  FORFEITED_STRIPE: "Deposit kept",
  NONE: "No deposit",
};

export function DepositStatusBadge({ status }: { status: string }) {
  return (
    <span className="whitespace-nowrap text-[13px] text-ink-2">
      {DEPOSIT_LABELS[status] ?? status}
    </span>
  );
}
