export function BookingStatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    CONFIRMED: "border-success/35 bg-success/10 text-success",
    COMPLETED: "border-ink/20 bg-surface-2 text-ink",
    CANCELLED: "border-danger/35 bg-danger/10 text-danger",
    NO_SHOW: "border-warning/40 bg-warning/12 text-warning",
  };

  const labels: Record<string, string> = {
    CONFIRMED: "Confirmed",
    COMPLETED: "Completed",
    CANCELLED: "Cancelled",
    NO_SHOW: "No-show",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border whitespace-nowrap px-2.5 py-0.5 font-mono-num text-[11px] font-medium leading-none ${
        styles[status] ?? "border-line bg-surface-2 text-ink-2"
      }`}
    >
      {labels[status] ?? status}
    </span>
  );
}

export function DepositStatusBadge({ status }: { status: string }) {
  const labels: Record<string, string> = {
    HELD_DEMO: "Held (Demo)",
    REFUNDED_DEMO: "Refunded (Demo)",
    FORFEITED_DEMO: "Forfeited (Demo)",
    HELD_STRIPE: "Held (Stripe)",
    REFUNDED_STRIPE: "Refunded (Stripe)",
    FORFEITED_STRIPE: "Forfeited (Stripe)",
    NONE: "No deposit",
  };

  const isHeld = status.startsWith("HELD");
  const isForfeited = status.startsWith("FORFEITED");

  const cls = isHeld
    ? "border-success/35 bg-success/10 text-success"
    : isForfeited
      ? "border-warning/40 bg-warning/12 text-warning"
      : "border-line bg-surface-2 text-ink-2";

  return (
    <span
      className={`inline-flex items-center rounded-full border whitespace-nowrap px-2.5 py-0.5 font-mono-num text-[11px] font-medium leading-none ${cls}`}
    >
      {labels[status] ?? status}
    </span>
  );
}
