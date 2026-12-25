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
    <div className="flex flex-wrap items-center gap-1.5">
      <button
        type="button"
        disabled={loading !== null}
        onClick={() => updateStatus("COMPLETED")}
        className="rounded-full bg-[#ecfdf5] px-3 py-1.5 text-[12px] font-medium text-[#209e54] transition-all duration-300 ease-out hover:bg-[#dcfce7] disabled:opacity-50"
      >
        {loading === "COMPLETED" ? "Saving..." : "Complete"}
      </button>
      <button
        type="button"
        disabled={loading !== null}
        onClick={() => updateStatus("NO_SHOW")}
        className="rounded-full bg-[#fffbeb] px-3 py-1.5 text-[12px] font-medium text-[#b45309] transition-all duration-300 ease-out hover:bg-[#fef3c7] disabled:opacity-50"
      >
        {loading === "NO_SHOW" ? "Saving..." : "No-show"}
      </button>
      {!compact && (
        <div className="ml-auto border-l border-[#e8e5ec] pl-3">
          <HoldToConfirmButton
            label="Cancel & refund deposit"
            busyLabel="Cancelling..."
            busy={loading === "CANCELLED"}
            disabled={loading !== null}
            onConfirm={() => updateStatus("CANCELLED")}
            hint="Hold"
            hintPosition="inline"
            className="rounded-full px-3.5 py-1.5 font-medium"
          />
        </div>
      )}
      {error && (
        <span role="alert" className="text-[12.5px] font-medium text-[#dc2626]">
          {error}
        </span>
      )}
    </div>
  );
}
