export function BookingStatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    CONFIRMED: "border-[#214e3e]/25 bg-[#214e3e]/10 text-[#214e3e]",
    COMPLETED: "border-[#1c1917]/20 bg-[#1c1917]/5 text-[#1c1917]",
    CANCELLED: "border-[#a84225]/25 bg-[#a84225]/10 text-[#a84225]",
    NO_SHOW: "border-[#9a5b13]/30 bg-[#9a5b13]/10 text-[#9a5b13]",
  };

  const labels: Record<string, string> = {
    CONFIRMED: "Confirmed",
    COMPLETED: "Completed",
    CANCELLED: "Cancelled",
    NO_SHOW: "No-show",
  };

  return (
    <span
      className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium ${
        styles[status] ?? "border-[#ddd5c7] bg-[#f2ece1] text-[#57534e]"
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

  const isRefunded = status.startsWith("REFUNDED");
  const isForfeited = status.startsWith("FORFEITED");

  const cls = isRefunded
    ? "border-[#57534e]/25 bg-[#f2ece1] text-[#57534e]"
    : isForfeited
      ? "border-[#9a5b13]/30 bg-[#9a5b13]/10 text-[#9a5b13]"
      : "border-[#214e3e]/25 bg-[#214e3e]/10 text-[#214e3e]";

  return (
    <span className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium ${cls}`}>
      {labels[status] ?? status}
    </span>
  );
}
