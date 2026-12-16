"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DateTime } from "luxon";
import { formatDuration, formatMoney } from "@/lib/format";
import { BookingStatusBadge, DepositStatusBadge } from "@/components/StatusBadge";
import { HoldToConfirmButton } from "@/components/HoldToConfirmButton";
import { SlotsSkeleton } from "@/components/SlotsSkeleton";

interface ManageProps {
  manageToken: string;
  booking: {
    id: string;
    status: string;
    startAtIso: string;
    endAtIso: string;
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    notes: string;
    priceCents: number;
    depositCents: number;
    depositStatus: string;
    paymentProvider: string;
    paymentReference: string;
    cancellationReason: string | null;
  };
  business: {
    name: string;
    slug: string;
    address: string;
    phone: string;
    timezone: string;
    currency: string;
    maxAdvanceDays: number;
    cancellationWindowHours: number;
    isDemo: boolean;
  };
  service: {
    id: string;
    name: string;
    durationMinutes: number;
  };
  staff: {
    id: string;
    name: string;
    roleTitle: string;
  };
  allStaff: Array<{ id: string; name: string; roleTitle: string }>;
  reminders: Array<{
    id: string;
    type: string;
    status: string;
    scheduledForIso: string;
    sentAtIso: string | null;
    deliveryNote: string;
  }>;
  todayDate: string;
  eligibleForRefund: boolean;
  canModifyOnline: boolean;
}

interface SlotOption {
  startAt: string;
  localTimeLabel: string;
}

export function ManageBookingClient(props: ManageProps) {
  const router = useRouter();
  const { booking, business, service, staff, allStaff, reminders } = props;

  const [showReschedule, setShowReschedule] = useState(false);
  const [newDate, setNewDate] = useState(
    DateTime.fromISO(booking.startAtIso, { zone: business.timezone }).toISODate() ??
      props.todayDate
  );
  const [newStaffId, setNewStaffId] = useState(staff.id);
  const [slots, setSlots] = useState<SlotOption[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [pickedSlot, setPickedSlot] = useState<string>("");

  const [cancelReason, setCancelReason] = useState("");
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    if (!showReschedule) return;
    let active = true;

    async function load() {
      setLoadingSlots(true);
      setPickedSlot("");
      try {
        const qs = new URLSearchParams({
          serviceId: service.id,
          staffId: newStaffId,
          date: newDate,
          excludeBookingId: booking.id,
        });
        const res = await fetch(
          `/api/public/business/${business.slug}/availability?${qs.toString()}`
        );
        const data = await res.json();
        if (active) {
          setSlots(res.ok ? data.slots ?? [] : []);
          setLoadingSlots(false);
        }
      } catch {
        if (active) {
          setSlots([]);
          setLoadingSlots(false);
        }
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [showReschedule, business.slug, service.id, newStaffId, newDate, booking.id]);

  async function handleCancel() {
    setActionLoading(true);
    setActionError(null);
    setActionMessage(null);
    try {
      const res = await fetch(`/api/public/manage/${props.manageToken}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: cancelReason }),
      });
      const data = await res.json();
      if (!res.ok) {
        setActionError(data.error ?? "Could not cancel appointment.");
        setActionLoading(false);
        return;
      }
      setActionMessage(data.refundNote ?? "Appointment cancelled.");
      setShowCancelConfirm(false);
      setActionLoading(false);
      router.refresh();
    } catch {
      setActionError("Network error while cancelling.");
      setActionLoading(false);
    }
  }

  async function handleReschedule(e: React.FormEvent) {
    e.preventDefault();
    if (!pickedSlot) return;
    setActionLoading(true);
    setActionError(null);
    setActionMessage(null);

    try {
      const res = await fetch(`/api/public/manage/${props.manageToken}/reschedule`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          startAt: pickedSlot,
          staffId: newStaffId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setActionError(data.error ?? "Could not reschedule appointment.");
        setActionLoading(false);
        return;
      }
      setShowReschedule(false);
      setActionMessage("Your appointment time has been updated.");
      setActionLoading(false);
      router.refresh();
    } catch {
      setActionError("Network error while rescheduling.");
      setActionLoading(false);
    }
  }

  const whenFormatted = DateTime.fromISO(booking.startAtIso, {
    zone: business.timezone,
  }).toFormat("EEEE, MMMM d, yyyy 'at' h:mm a ZZZZ");

  return (
    <div className="space-y-6">
      <div className="rounded-sm border border-[#e2d7cf] border-t-2 border-t-[#5c1a24] bg-[#ffffff] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#e2d7cf] pb-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5c1a24]">
              {business.name}
            </p>
            <h1 className="font-display mt-1 text-2xl font-extrabold tracking-tight text-[#241419]">
              Manage your appointment
            </h1>
            <p className="mt-1 font-mono-num text-xs text-[#6f5f63]">{business.address}</p>
          </div>
          <div className="flex items-center gap-2">
            <BookingStatusBadge status={booking.status} />
            <DepositStatusBadge status={booking.depositStatus} />
          </div>
        </div>

        <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-[11px] uppercase tracking-wider text-[#6f5f63]">
              Service
            </dt>
            <dd className="mt-1 font-medium text-[#241419]">
              {service.name} ({formatDuration(service.durationMinutes)})
            </dd>
          </div>
          <div>
            <dt className="text-[11px] uppercase tracking-wider text-[#6f5f63]">Staff</dt>
            <dd className="mt-1 font-medium text-[#241419]">
              {staff.name} · {staff.roleTitle}
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-[11px] uppercase tracking-wider text-[#6f5f63]">
              Date &amp; time
            </dt>
            <dd className="mt-1 font-mono-num font-medium text-[#241419]">
              {whenFormatted}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] uppercase tracking-wider text-[#6f5f63]">
              Customer
            </dt>
            <dd className="mt-1 text-[#241419]">
              {booking.customerName} ({booking.customerEmail})
            </dd>
          </div>
          <div>
            <dt className="text-[11px] uppercase tracking-wider text-[#6f5f63]">
              Price &amp; deposit
            </dt>
            <dd className="mt-1 font-mono-num text-[#241419]">
              {formatMoney(booking.priceCents, business.currency)} total ·{" "}
              {formatMoney(booking.depositCents, business.currency)} deposit
            </dd>
          </div>
        </dl>

        {booking.notes && (
          <p className="mt-4 rounded-[2px] border border-[#e2d7cf] bg-[#fbf9f6] px-3 py-2 text-xs text-[#6f5f63]">
            Note: {booking.notes}
          </p>
        )}

        {actionMessage && (
          <p className="mt-4 rounded-[2px] border border-[#b08a3c]/60 bg-[#f4efe8] px-3 py-2 text-sm text-[#241419]">
            {actionMessage}
          </p>
        )}
        {actionError && (
          <p className="mt-4 rounded-[2px] border border-[#5c1a24]/30 bg-[#5c1a24]/10 px-3 py-2 text-sm text-[#5c1a24]">
            {actionError}
          </p>
        )}

        {booking.status === "CONFIRMED" && props.canModifyOnline && (
          <div className="mt-6 border-t border-[#e2d7cf] pt-5">
            <p className="text-xs text-[#6f5f63]">
              Policy: Reschedule or cancel at least{" "}
              <span className="font-semibold text-[#241419]">
                {business.cancellationWindowHours} hours
              </span>{" "}
              before your appointment for a deposit refund.{" "}
              {props.eligibleForRefund
                ? "You're currently outside the cutoff window, so cancelling will refund your deposit."
                : "You're inside the late window, so cancelling forfeits the deposit and online rescheduling is closed."}
            </p>

            <div className="mt-4 flex flex-wrap gap-3">
              {props.eligibleForRefund && (
                <button
                  type="button"
                  onClick={() => {
                    setShowReschedule((v) => !v);
                    setShowCancelConfirm(false);
                  }}
                  className="rounded-sm border border-[#241419] bg-[#ffffff] px-4 py-2 text-sm font-medium text-[#241419] transition hover:bg-[#f4efe8]"
                >
                  {showReschedule ? "Close reschedule" : "Reschedule appointment"}
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setShowCancelConfirm((v) => !v);
                  setShowReschedule(false);
                }}
                className="rounded-sm border border-[#5c1a24] bg-[#ffffff] px-4 py-2 text-sm font-medium text-[#5c1a24] transition hover:bg-[#5c1a24]/10"
              >
                {showCancelConfirm ? "Keep appointment" : "Cancel appointment"}
              </button>
            </div>

            {showReschedule && (
              <form
                onSubmit={handleReschedule}
                className="mt-5 rounded-sm border border-[#e2d7cf] bg-[#fbf9f6] p-4"
              >
                <h2 className="text-sm font-semibold text-[#241419]">
                  Choose a new time
                </h2>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-[#6f5f63]">
                      Date
                    </label>
                    <input
                      type="date"
                      min={props.todayDate}
                      value={newDate}
                      onChange={(e) => setNewDate(e.target.value)}
                      className="mt-1 w-full rounded-[2px] border border-[#e2d7cf] bg-[#ffffff] px-3 py-2 font-mono-num text-xs text-[#241419]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#6f5f63]">
                      Staff
                    </label>
                    <select
                      value={newStaffId}
                      onChange={(e) => setNewStaffId(e.target.value)}
                      className="mt-1 w-full rounded-[2px] border border-[#e2d7cf] bg-[#ffffff] px-3 py-2 text-xs text-[#241419]"
                    >
                      <option value="any">First available</option>
                      {allStaff.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="mt-3">
                  <span className="sr-only" role="status" aria-live="polite">
                    {loadingSlots ? "Loading open slots..." : ""}
                  </span>
                  {loadingSlots ? (
                    <SlotsSkeleton variant="compact" />
                  ) : slots.length === 0 ? (
                    <p className="text-xs text-[#6f5f63]">
                      No openings on that day. Try another date.
                    </p>
                  ) : (
                    <div
                      key={`${newDate}-${newStaffId}`}
                      className="slotwise-reveal grid grid-cols-3 gap-2 sm:grid-cols-5"
                    >
                      {slots.map((s) => (
                        <button
                          key={s.startAt}
                          type="button"
                          onClick={() => setPickedSlot(s.startAt)}
                          className={`rounded-[2px] border px-2 py-1.5 font-mono-num text-xs ${
                            pickedSlot === s.startAt
                              ? "border-[#5c1a24] bg-[#5c1a24] text-[#fbf9f6]"
                              : "border-[#e2d7cf] bg-[#ffffff] text-[#241419] hover:border-[#5c1a24]"
                          }`}
                        >
                          {s.localTimeLabel}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={!pickedSlot || actionLoading}
                  className="mt-4 rounded-sm bg-[#5c1a24] px-4 py-2 text-xs font-semibold text-[#fbf9f6] transition hover:bg-[#47131c] disabled:opacity-50"
                >
                  {actionLoading ? "Saving..." : "Confirm new time"}
                </button>
              </form>
            )}

            {showCancelConfirm && (
              <div className="mt-5 rounded-sm border border-[#5c1a24]/30 bg-[#5c1a24]/5 p-4">
                <p className="text-sm font-semibold text-[#241419]">
                  {props.eligibleForRefund
                    ? `Cancel appointment & refund ${formatMoney(booking.depositCents, business.currency)} (${booking.paymentProvider === "DEMO" ? "Demo mode" : "Stripe"})`
                    : `Cancel appointment & forfeit ${formatMoney(booking.depositCents, business.currency)} deposit`}
                </p>
                <p className="mt-1 text-xs text-[#6f5f63]">
                  {props.eligibleForRefund
                    ? "Your time slot will reopen for other customers and your demo deposit will be marked refunded."
                    : `Because this is inside the ${business.cancellationWindowHours}-hour window, the deposit isn't refunded.`}
                </p>
                <input
                  type="text"
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="Optional reason for cancelling"
                  className="mt-3 w-full rounded-[2px] border border-[#e2d7cf] bg-[#ffffff] px-3 py-2 text-xs text-[#241419]"
                />
                <div className="mt-3 flex gap-2">
                  <HoldToConfirmButton
                    label="Confirm cancellation"
                    busyLabel="Cancelling..."
                    busy={actionLoading}
                    disabled={actionLoading}
                    onConfirm={handleCancel}
                    hint="Hold to confirm"
                    hintPosition="below"
                    className="rounded-sm px-4 py-2 font-semibold"
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {booking.status === "CANCELLED" && booking.cancellationReason && (
          <p className="mt-5 border-t border-[#e2d7cf] pt-4 text-xs text-[#6f5f63]">
            Cancellation reason: {booking.cancellationReason}
          </p>
        )}
      </div>

      <div className="rounded-sm border border-[#e2d7cf] bg-[#ffffff] p-6">
        <h2 className="font-display text-lg font-bold tracking-tight text-[#241419]">
          Scheduled email reminders (Demo stub)
        </h2>
        <div className="mt-3 divide-y divide-[#e2d7cf] text-xs">
          {reminders.map((r) => (
            <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <div>
                <span className="font-mono-num font-medium text-[#241419]">{r.type}</span>
                <p className="text-[#6f5f63]">
                  {r.deliveryNote ||
                    `Scheduled for ${DateTime.fromISO(r.scheduledForIso, {
                      zone: business.timezone,
                    }).toFormat("MMM d, h:mm a")}`}
                </p>
              </div>
              <span className="rounded-[2px] border border-[#e2d7cf] bg-[#f4efe8] px-2 py-0.5 font-mono-num text-[11px] uppercase text-[#6f5f63]">
                {r.status}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="text-center text-xs text-[#6f5f63]">
        <Link href={`/b/${business.slug}`} className="underline hover:text-[#241419]">
          Back to {business.name} booking page
        </Link>
      </div>
    </div>
  );
}
