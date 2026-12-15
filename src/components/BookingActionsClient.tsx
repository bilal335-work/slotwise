"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function BookingActionsClient({
  bookingId,
  currentStatus,
  compact = false,
}: {
  bookingId: string;
  currentStatus: string;
  compact?: boolean;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function updateStatus(status: "COMPLETED" | "NO_SHOW" | "CANCELLED") {
    setLoading(status);
    setError(null);
    try {
      const res = await fetch(`/api/dashboard/bookings/${bookingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Update failed.");
        setLoading(null);
        return;
      }
      setLoading(null);
      router.refresh();
    } catch {
      setError("Network error.");
      setLoading(null);
    }
  }

  if (currentStatus !== "CONFIRMED") {
    return null;
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        disabled={loading !== null}
        onClick={() => updateStatus("COMPLETED")}
        className="rounded border border-[#214e3e]/40 bg-[#214e3e]/10 px-2.5 py-1 text-xs font-medium text-[#214e3e] transition hover:bg-[#214e3e]/20 disabled:opacity-50"
      >
        {loading === "COMPLETED" ? "Saving..." : "Mark completed"}
      </button>
      <button
        type="button"
        disabled={loading !== null}
        onClick={() => updateStatus("NO_SHOW")}
        className="rounded border border-[#9a5b13]/40 bg-[#9a5b13]/10 px-2.5 py-1 text-xs font-medium text-[#9a5b13] transition hover:bg-[#9a5b13]/20 disabled:opacity-50"
      >
        {loading === "NO_SHOW" ? "Saving..." : "Mark no-show"}
      </button>
      {!compact && (
        <button
          type="button"
          disabled={loading !== null}
          onClick={() => updateStatus("CANCELLED")}
          className="rounded border border-[#a84225]/40 bg-[#a84225]/10 px-2.5 py-1 text-xs font-medium text-[#a84225] transition hover:bg-[#a84225]/20 disabled:opacity-50"
        >
          {loading === "CANCELLED" ? "Cancelling..." : "Cancel & refund deposit"}
        </button>
      )}
      {error && <span className="text-xs text-[#a84225]">{error}</span>}
    </div>
  );
}
