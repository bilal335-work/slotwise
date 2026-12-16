"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { HoldToConfirmButton } from "@/components/HoldToConfirmButton";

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
        className="rounded-[3px] border border-ink/30 bg-surface px-2.5 py-1 text-xs font-medium text-ink transition hover:bg-surface-2 disabled:opacity-50"
      >
        {loading === "COMPLETED" ? "Saving..." : "Mark completed"}
      </button>
      <button
        type="button"
        disabled={loading !== null}
        onClick={() => updateStatus("NO_SHOW")}
        className="rounded-[3px] border border-accent/50 bg-accent/10 px-2.5 py-1 text-xs font-medium text-warning transition hover:bg-accent/20 disabled:opacity-50"
      >
        {loading === "NO_SHOW" ? "Saving..." : "Mark no-show"}
      </button>
      {!compact && (
        <div className="ml-auto border-l border-line pl-3">
          <HoldToConfirmButton
            label="Cancel & refund deposit"
            busyLabel="Cancelling..."
            busy={loading === "CANCELLED"}
            disabled={loading !== null}
            onConfirm={() => updateStatus("CANCELLED")}
            hint="Hold"
            hintPosition="inline"
            className="rounded-[3px] px-2.5 py-1 font-medium"
          />
        </div>
      )}
      {error && (
        <span role="alert" className="text-xs text-accent">
          {error}
        </span>
      )}
    </div>
  );
}
