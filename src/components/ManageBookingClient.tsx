"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DateTime } from "luxon";
import { Check } from "lucide-react";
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
  const [slotsFailed, setSlotsFailed] = useState(false);
  const [slotsRetry, setSlotsRetry] = useState(0);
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
      setSlotsFailed(false);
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
          setSlotsFailed(!res.ok);
          setLoadingSlots(false);
        }
      } catch {
        if (active) {
          setSlots([]);
          setSlotsFailed(true);
          setLoadingSlots(false);
        }
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [showReschedule, business.slug, service.id, newStaffId, newDate, booking.id, slotsRetry]);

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

  const startDt = DateTime.fromISO(booking.startAtIso, { zone: business.timezone });
  const whenFormatted = startDt.toFormat("EEEE, MMMM d, yyyy 'at' h:mm a ZZZZ");

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-[6px] border border-line bg-surface">
        <div className="bg-teal px-6 py-5 text-on-teal">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="font-mono-num text-[11px] font-medium uppercase tracking-[0.14em] text-on-teal/75">
                {business.name}
              </p>
              <h1 className="font-display mt-1 text-2xl tracking-tight text-on-teal sm:text-3xl">
                Manage your appointment
              </h1>
              <p className="mt-1 font-mono-num text-xs text-on-teal/75">
                {business.address}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 rounded-[3px] bg-surface px-2.5 py-1.5">
              <BookingStatusBadge status={booking.status} />
              <DepositStatusBadge status={booking.depositStatus} />
            </div>
          </div>
        </div>

        {/* Diary time ruler record rows */}
        <div className="divide-y divide-line">
          <div className="flex items-stretch">
            <div className="relative flex w-24 shrink-0 flex-col justify-center border-r border-line bg-paper px-3 py-4 font-mono-num">
              <span
                className="absolute -right-[1px] top-5 h-[1px] w-2 bg-accent"
                aria-hidden="true"
              />
              <span className="text-xs font-semibold text-ink">
                {startDt.toFormat("HH:mm")}
              </span>
              <span className="mt-0.5 text-[10px] text-ink-2">
                {formatDuration(service.durationMinutes)}
              </span>
            </div>
            <div className="flex-1 px-5 py-4">
              <p className="font-mono-num text-[11px] uppercase tracking-wider text-ink-2">
                Date &amp; time
              </p>
              <p className="mt-1 font-mono-num text-sm font-semibold text-ink">
                {whenFormatted}
              </p>
            </div>
          </div>

          <dl className="grid divide-y divide-line text-sm sm:grid-cols-2 sm:divide-x sm:divide-y-0">
            <div className="px-5 py-4">
              <dt className="font-mono-num text-[11px] uppercase tracking-wider text-ink-2">
                Service
              </dt>
              <dd className="mt-1 font-semibold text-ink">
                {service.name} ({formatDuration(service.durationMinutes)})
              </dd>
            </div>
            <div className="px-5 py-4">
              <dt className="font-mono-num text-[11px] uppercase tracking-wider text-ink-2">
                Staff
              </dt>
              <dd className="mt-1 font-semibold text-ink">
                {staff.name} · {staff.roleTitle}
              </dd>
            </div>
          </dl>

          <dl className="grid divide-y divide-line text-sm sm:grid-cols-2 sm:divide-x sm:divide-y-0">
            <div className="px-5 py-4">
              <dt className="font-mono-num text-[11px] uppercase tracking-wider text-ink-2">
                Customer
              </dt>
              <dd className="mt-1 text-ink">
                {booking.customerName} ({booking.customerEmail})
              </dd>
            </div>
            <div className="px-5 py-4">
              <dt className="font-mono-num text-[11px] uppercase tracking-wider text-ink-2">
                Price &amp; deposit
              </dt>
              <dd className="mt-1 font-mono-num font-medium text-ink">
                {formatMoney(booking.priceCents, business.currency)} total ·{" "}
                {formatMoney(booking.depositCents, business.currency)} deposit
              </dd>
            </div>
          </dl>
        </div>

        <div className="p-6">
          {booking.notes && (
            <p className="mb-4 rounded-[3px] border border-line bg-paper px-3 py-2 text-xs text-ink-2">
              Note: {booking.notes}
            </p>
          )}

          {actionMessage && (
            <p
              role="status"
              className="mb-4 rounded-[3px] border border-success/35 bg-success/10 px-3 py-2 text-sm text-success"
            >
              {actionMessage}
            </p>
          )}
          {actionError && (
            <p
              role="alert"
              className="mb-4 rounded-[3px] border border-danger/35 bg-danger/10 px-3 py-2 text-sm text-danger"
            >
              {actionError}
            </p>
          )}

          {booking.status === "CONFIRMED" && props.canModifyOnline && (
            <div className="border-t border-line pt-5">
              <p className="max-w-[65ch] text-xs leading-relaxed text-ink-2">
                Policy: Reschedule or cancel at least{" "}
                <span className="font-mono-num font-semibold text-ink">
                  {business.cancellationWindowHours} hours
                </span>{" "}
                before your appointment for a deposit refund.{" "}
                {props.eligibleForRefund
                  ? "You're currently outside the cutoff window, so cancelling will refund your deposit."
                  : "You're inside the late window, so cancelling forfeits the deposit and online rescheduling is closed."}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-3">
                {props.eligibleForRefund && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowReschedule((v) => !v);
                      setShowCancelConfirm(false);
                    }}
                    className="rounded-[3px] border border-ink bg-surface px-4 py-2 text-sm font-medium text-ink transition hover:bg-surface-2"
                  >
                    {showReschedule ? "Close reschedule" : "Reschedule appointment"}
                  </button>
                )}

                <div
                  className={
                    props.eligibleForRefund
                      ? "ml-auto sm:border-l sm:border-line sm:pl-4"
                      : "ml-auto"
                  }
                >
                  <button
                    type="button"
                    onClick={() => {
                      setShowCancelConfirm((v) => !v);
                      setShowReschedule(false);
                    }}
                    className="rounded-[3px] border border-danger/50 bg-surface px-4 py-2 text-sm font-medium text-danger transition hover:bg-danger/10"
                  >
                    {showCancelConfirm ? "Keep appointment" : "Cancel appointment"}
                  </button>
                </div>
              </div>

              {showReschedule && (
                <form
                  onSubmit={handleReschedule}
                  className="mt-5 rounded-[6px] border border-line bg-paper p-5"
                >
                  <h2 className="text-sm font-semibold text-ink">
                    Choose a new time
                  </h2>
                  <div className="mt-3 grid gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="reschedule-date"
                        className="block font-mono-num text-[11px] font-medium uppercase tracking-wider text-ink-2"
                      >
                        Date
                      </label>
                      <input
                        id="reschedule-date"
                        type="date"
                        min={props.todayDate}
                        value={newDate}
                        onChange={(e) => setNewDate(e.target.value)}
                        className="mt-1.5 w-full rounded-[3px] border border-line bg-surface px-3 py-2 font-mono-num text-xs text-ink"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="reschedule-staff"
                        className="block font-mono-num text-[11px] font-medium uppercase tracking-wider text-ink-2"
                      >
                        Staff
                      </label>
                      <select
                        id="reschedule-staff"
                        value={newStaffId}
                        onChange={(e) => setNewStaffId(e.target.value)}
                        className="mt-1.5 w-full rounded-[3px] border border-line bg-surface px-3 py-2 text-xs text-ink"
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

                  <div className="mt-4 min-h-[30px]">
                    <span className="sr-only" role="status" aria-live="polite">
                      {loadingSlots ? "Loading open slots..." : ""}
                    </span>
                    {loadingSlots ? (
                      <SlotsSkeleton variant="compact" />
                    ) : slotsFailed ? (
                      <div role="alert" className="text-xs text-danger">
                        <p>Openings failed to load, so this is not a fully booked day.</p>
                        <button
                          type="button"
                          onClick={() => setSlotsRetry((v) => v + 1)}
                          className="mt-1.5 rounded-[3px] border border-danger bg-surface px-2.5 py-1 font-semibold transition hover:bg-surface-2"
                        >
                          Try loading openings again
                        </button>
                      </div>
                    ) : slots.length === 0 ? (
                      <p className="text-xs text-ink-2">
                        Fully booked that day, no openings left. Try another date or first
                        available staff.
                      </p>
                    ) : (
                      <div
                        key={`${newDate}-${newStaffId}`}
                        className="slotwise-reveal grid grid-cols-3 gap-2 sm:grid-cols-5"
                      >
                        {slots.map((s) => {
                          const isPicked = pickedSlot === s.startAt;
                          return (
                            <button
                              key={s.startAt}
                              type="button"
                              aria-pressed={isPicked}
                              onClick={() => setPickedSlot(s.startAt)}
                              className={`flex items-center justify-center gap-1.5 rounded-[3px] border px-2 py-2 font-mono-num text-xs transition ${
                                isPicked
                                  ? "border-accent bg-accent font-semibold text-surface"
                                  : "border-line bg-surface font-medium text-ink hover:border-ink"
                              }`}
                            >
                              {isPicked && (
                                <Check
                                  className="h-3.5 w-3.5 shrink-0"
                                  strokeWidth={2.5}
                                  aria-hidden="true"
                                />
                              )}
                              <span>{s.localTimeLabel}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="mt-4">
                    <button
                      type="submit"
                      disabled={!pickedSlot || actionLoading}
                      aria-describedby={!pickedSlot ? "reschedule-submit-hint" : undefined}
                      className="rounded-[3px] bg-accent px-4 py-2 text-xs font-semibold text-surface transition hover:bg-accent-hover disabled:opacity-50"
                    >
                      {actionLoading ? "Saving..." : "Confirm new time"}
                    </button>
                    {!pickedSlot && (
                      <p
                        id="reschedule-submit-hint"
                        className="mt-1.5 font-mono-num text-xs text-ink-2"
                      >
                        Pick one of the open times above to enable this.
                      </p>
                    )}
                  </div>
                </form>
              )}

              {showCancelConfirm && (
                <div className="mt-5 rounded-[6px] border border-danger/35 bg-danger/5 p-5">
                  <p className="text-sm font-semibold text-ink">
                    {props.eligibleForRefund
                      ? `Cancel appointment & refund ${formatMoney(booking.depositCents, business.currency)} (${booking.paymentProvider === "DEMO" ? "Demo mode" : "Stripe"})`
                      : `Cancel appointment & forfeit ${formatMoney(booking.depositCents, business.currency)} deposit`}
                  </p>
                  <p className="mt-1 max-w-[65ch] text-xs leading-relaxed text-ink-2">
                    {props.eligibleForRefund
                      ? "Your time slot will reopen for other customers and your demo deposit will be marked refunded."
                      : `Because this is inside the ${business.cancellationWindowHours}-hour window, the deposit isn't refunded.`}
                  </p>
                  <label
                    htmlFor="cancel-reason"
                    className="mt-3 block text-xs font-medium text-ink"
                  >
                    Reason (optional)
                  </label>
                  <input
                    id="cancel-reason"
                    type="text"
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    placeholder="Schedule conflict or feeling unwell"
                    className="mt-1.5 w-full rounded-[3px] border border-line bg-surface px-3 py-2 text-xs text-ink"
                  />
                  <div className="mt-4 flex gap-2">
                    <HoldToConfirmButton
                      label="Confirm cancellation"
                      busyLabel="Cancelling..."
                      busy={actionLoading}
                      disabled={actionLoading}
                      onConfirm={handleCancel}
                      hint="Hold to confirm"
                      hintPosition="below"
                      className="rounded-[3px] px-4 py-2 font-semibold"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {booking.status === "CANCELLED" && booking.cancellationReason && (
            <p className="border-t border-line pt-4 text-xs text-ink-2">
              Cancellation reason: {booking.cancellationReason}
            </p>
          )}
        </div>
      </section>

      <section className="overflow-hidden rounded-[6px] border border-line bg-surface">
        <div className="border-b border-line bg-paper px-6 py-4">
          <h2 className="font-display text-lg tracking-tight text-ink">
            Scheduled email reminders (Demo stub)
          </h2>
        </div>
        {reminders.length === 0 ? (
          <p className="p-6 text-xs text-ink-2">
            No email reminders are scheduled yet. They appear once the booking is confirmed.
          </p>
        ) : (
          <div className="divide-y divide-line text-xs">
            {reminders.map((r) => (
              <div key={r.id} className="flex items-stretch">
                <div className="relative w-24 shrink-0 border-r border-line bg-paper px-3 py-3 font-mono-num text-[11px] font-medium text-ink">
                  <span
                    className="absolute -right-[1px] top-4 h-[1px] w-1.5 bg-ink-2"
                    aria-hidden="true"
                  />
                  {DateTime.fromISO(r.scheduledForIso, {
                    zone: business.timezone,
                  }).toFormat("MMM d, HH:mm")}
                </div>
                <div className="flex flex-1 flex-wrap items-center justify-between gap-2 px-5 py-3">
                  <div>
                    <span className="font-mono-num font-semibold text-ink">
                      {r.type}
                    </span>
                    <p className="mt-0.5 text-ink-2">
                      {r.deliveryNote ||
                        `Scheduled for ${DateTime.fromISO(r.scheduledForIso, {
                          zone: business.timezone,
                        }).toFormat("MMM d, h:mm a")}`}
                    </p>
                  </div>
                  <span className="rounded-full border border-line bg-surface-2 px-2.5 py-0.5 font-mono-num text-[11px] uppercase text-ink-2">
                    {r.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="text-center text-xs text-ink-2">
        <Link
          href={`/b/${business.slug}`}
          className="font-medium underline hover:text-ink"
        >
          Back to {business.name} booking page
        </Link>
      </div>
    </div>
  );
}
