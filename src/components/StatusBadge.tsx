export function BookingStatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    CONFIRMED: "border-[#2e5e4e]/35 bg-[#2e5e4e]/10 text-[#2e5e4e]",
    COMPLETED: "border-[#241419]/20 bg-[#f4efe8] text-[#241419]",
    CANCELLED: "border-[#5c1a24]/30 bg-[#5c1a24]/10 text-[#5c1a24]",
    NO_SHOW: "border-[#b08a3c]/50 bg-[#b08a3c]/15 text-[#7a5b1b]",
  };

  const labels: Record<string, string> = {
    CONFIRMED: "Confirmed",
    COMPLETED: "Completed",
    CANCELLED: "Cancelled",
    NO_SHOW: "No-show",
  };

  return (
    <span
      className={`inline-flex items-center rounded-[2px] border px-1.5 py-0.5 text-[11px] font-medium leading-none ${
        styles[status] ?? "border-[#e2d7cf] bg-[#f4efe8] text-[#6f5f63]"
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
    ? "border-[#2e5e4e]/35 bg-[#2e5e4e]/10 text-[#2e5e4e]"
    : isForfeited
      ? "border-[#b08a3c]/50 bg-[#b08a3c]/15 text-[#7a5b1b]"
      : "border-[#e2d7cf] bg-[#f4efe8] text-[#6f5f63]";

  return (
    <span
      className={`inline-flex items-center rounded-[2px] border px-1.5 py-0.5 text-[11px] font-medium leading-none ${cls}`}
    >
      {labels[status] ?? status}
    </span>
  );
}
