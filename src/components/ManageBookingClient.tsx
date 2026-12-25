"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DateTime } from "luxon";
import { Check, MapPin } from "lucide-react";
import {
  formatDuration,
  formatMoney,
  reminderStatusLabel,
  reminderTypeLabel,
} from "@/lib/format";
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
      {/* Rose-Plum Header Banner */}
      <section className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-[#3a1b2d] via-[#53213e] to-[#7c2954] px-6 py-6 text-white sm:px-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(50% 80% at 92% 15%, rgba(227, 139, 179, 0.32) 0%, transparent 65%), radial-gradient(45% 80% at 8% 100%, rgba(173, 66, 120, 0.32) 0%, transparent 65%)",
          }}
        />
        <div className="relative z-10 flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-wider text-white/75">
              {business.name}
            </p>
            <h1 className="mt-1 text-[26px] font-semibold tracking-[-0.02em] sm:text-[32px]">
              Manage Your Appointment
            </h1>
            {business.address && (
              <p className="mt-1.5 inline-flex items-center gap-1.5 text-[13px] text-white/85">
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                {business.address}
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <BookingStatusBadge status={booking.status} />
            <DepositStatusBadge status={booking.depositStatus} />
          </div>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-12 lg:items-start">
        <section className="sw-card overflow-hidden lg:col-span-7">
          <div className="divide-y divide-[#edeaf1]">
            <div className="flex items-stretch">
              <div className="flex w-28 shrink-0 flex-col justify-center border-r border-[#edeaf1] bg-[#f5f3f7] px-5 py-4 font-mono-num">
                <span className="text-[15px] font-bold text-[#ad4278]">
                  {startDt.toFormat("HH:mm")}
                </span>
                <span className="mt-0.5 text-[11px] text-[#7c788b]">
                  {formatDuration(service.durationMinutes)}
                </span>
              </div>
              <div className="flex-1 px-5 py-4">
                <p className="text-[12px] font-medium text-[#7c788b]">Date &amp; time</p>
                <p className="mt-1 font-mono-num text-[14px] font-semibold text-[#16141f]">
                  {whenFormatted}
                </p>
              </div>
            </div>

            <dl className="grid divide-y divide-[#edeaf1] text-[13.5px] sm:grid-cols-2 sm:divide-x sm:divide-y-0">
              <div className="px-5 py-4">
                <dt className="text-[12px] font-medium text-[#7c788b]">Service</dt>
                <dd className="mt-1 font-semibold text-[#16141f]">
                  {service.name} ({formatDuration(service.durationMinutes)})
                </dd>
              </div>
              <div className="px-5 py-4">
                <dt className="text-[12px] font-medium text-[#7c788b]">Specialist</dt>
                <dd className="mt-1 font-semibold text-[#16141f]">
                  {staff.name} · {staff.roleTitle}
                </dd>
              </div>
            </dl>

            <dl className="grid divide-y divide-[#edeaf1] text-[13.5px] sm:grid-cols-2 sm:divide-x sm:divide-y-0">
              <div className="px-5 py-4">
                <dt className="text-[12px] font-medium text-[#7c788b]">Customer</dt>
                <dd className="mt-1 text-[#16141f]">
                  {booking.customerName} ({booking.customerEmail})
                </dd>
              </div>
              <div className="px-5 py-4">
                <dt className="text-[12px] font-medium text-[#7c788b]">Price &amp; deposit</dt>
                <dd className="mt-1 font-mono-num font-semibold text-[#16141f]">
                  {formatMoney(booking.priceCents, business.currency)} total ·{" "}
                  <span className="text-[#ad4278]">
                    {formatMoney(booking.depositCents, business.currency)} deposit
                  </span>
                </dd>
              </div>
            </dl>
          </div>

          <div className="border-t border-[#edeaf1] p-6">
            {booking.notes && (
              <p className="mb-4 rounded-[14px] bg-[#f5f3f7] px-3.5 py-2.5 text-[12.5px] text-[#5c5969]">
                Note: {booking.notes}
              </p>
            )}

            {actionMessage && (
              <p
                role="status"
                className="mb-4 rounded-lg border border-[#bbf7d0] bg-[#ecfdf5] px-3.5 py-2.5 text-[13px] font-medium text-[#15803d]"
              >
                {actionMessage}
              </p>
            )}
            {actionError && (
              <p
                role="alert"
                className="mb-4 rounded-lg border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-[13px] font-medium text-[#dc2626]"
              >
                {actionError}
              </p>
            )}

            {booking.status === "CONFIRMED" && props.canModifyOnline && (
              <div>
                <p className="text-[13px] leading-relaxed text-[#64748b]">
                  Policy: Reschedule or cancel at least{" "}
                  <strong className="text-[#1e293b]">
                    {business.cancellationWindowHours} hours
                  </strong>{" "}
                  before your appointment for a deposit refund.{" "}
                  {props.eligibleForRefund
                    ? "You are still ahead of that cutoff, so cancelling now refunds your deposit."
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
                      className="rounded-full bg-[#3a1b2d] px-4 py-2 text-[13px] font-medium text-white transition-all duration-300 ease-out hover:bg-[#4e253d]"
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
                    className="rounded-full border border-[#fecaca] bg-[#fef2f2] px-4 py-2 text-[13px] font-medium text-[#dc2626] transition-all duration-300 ease-out hover:bg-[#fee2e2]"
                  >
                    {showCancelConfirm ? "Keep appointment" : "Cancel appointment"}
                  </button>
                </div>

                {showReschedule && (
                  <form
                    onSubmit={handleReschedule}
                    className="mt-5 rounded-[18px] bg-[#f5f3f7] p-5"
                  >
                    <h2 className="text-[14px] font-semibold text-[#16141f]">
                      Choose a new time
                    </h2>
                    <div className="mt-3 grid gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="reschedule-date"
                          className="block text-[12px] font-medium text-[#5c5969]"
                        >
                          Date
                        </label>
                        <input
                          id="reschedule-date"
                          type="date"
                          min={props.todayDate}
                          value={newDate}
                          onChange={(e) => setNewDate(e.target.value)}
                          className="mt-1.5 w-full rounded-[12px] border border-[#e3dfe9] bg-white px-3 py-2 font-mono-num text-[12.5px] text-[#16141f]"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="reschedule-staff"
                          className="block text-[12px] font-medium text-[#5c5969]"
                        >
                          Staff
                        </label>
                        <select
                          id="reschedule-staff"
                          value={newStaffId}
                          onChange={(e) => setNewStaffId(e.target.value)}
                          className="mt-1.5 w-full rounded-[12px] border border-[#e3dfe9] bg-white px-3 py-2 text-[12.5px] text-[#16141f]"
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
                      {loadingSlots ? (
                        <SlotsSkeleton variant="compact" />
                      ) : slotsFailed ? (
                        <div role="alert" className="text-[12.5px] text-[#dc2626]">
                          <p>Openings failed to load.</p>
                          <button
                            type="button"
                            onClick={() => setSlotsRetry((v) => v + 1)}
                            className="mt-1.5 rounded-full border border-[#dc2626] bg-white px-3 py-1 font-medium"
                          >
                            Retry
                          </button>
                        </div>
                      ) : slots.length === 0 ? (
                        <p className="text-[12.5px] text-[#7c788b]">
                          No open slots left that day. Try another date or first available.
                        </p>
                      ) : (
                        <div className="slotwise-reveal grid grid-cols-3 gap-2 sm:grid-cols-5">
                          {slots.map((s) => {
                            const isPicked = pickedSlot === s.startAt;
                            return (
                              <button
                                key={s.startAt}
                                type="button"
                                aria-pressed={isPicked}
                                onClick={() => setPickedSlot(s.startAt)}
                                className={`flex items-center justify-center gap-1 rounded-[12px] border px-2 py-2 font-mono-num text-[12px] transition-all duration-300 ease-out ${
                                  isPicked
                                    ? "border-[#3a1b2d] bg-[#3a1b2d] font-bold text-white"
                                    : "border-[#e3dfe9] bg-white font-medium text-[#16141f] hover:border-[#ad4278] hover:text-[#ad4278]"
                                }`}
                              >
                                {isPicked && (
                                  <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2.5} />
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
                        className="rounded-full bg-[#3a1b2d] px-4 py-2 text-[12.5px] font-medium text-white transition-all duration-300 ease-out hover:bg-[#4e253d] disabled:opacity-50"
                      >
                        {actionLoading ? "Saving..." : "Confirm new time"}
                      </button>
                    </div>
                  </form>
                )}

                {showCancelConfirm && (
                  <div className="mt-5 rounded-[18px] border border-[#fecaca] bg-[#fef2f2] p-5">
                    <p className="text-[14px] font-semibold text-[#16141f]">
                      {props.eligibleForRefund
                        ? `Cancel appointment & refund ${formatMoney(booking.depositCents, business.currency)}`
                        : `Cancel appointment & forfeit ${formatMoney(booking.depositCents, business.currency)} deposit`}
                    </p>
                    <p className="mt-1 text-[12.5px] leading-relaxed text-[#5c5969]">
                      {props.eligibleForRefund
                        ? "Your time slot will reopen immediately and your deposit will be marked refunded."
                        : `Because this is inside the ${business.cancellationWindowHours}-hour window, the deposit is forfeited per shop policy.`}
                    </p>
                    <label
                      htmlFor="cancel-reason"
                      className="mt-3 block text-[12px] font-medium text-[#5c5969]"
                    >
                      Reason (optional)
                    </label>
                    <input
                      id="cancel-reason"
                      type="text"
                      value={cancelReason}
                      onChange={(e) => setCancelReason(e.target.value)}
                      placeholder="Schedule conflict or feeling unwell"
                      className="mt-1.5 w-full rounded-[12px] border border-[#e3dfe9] bg-white px-3 py-2 text-[12.5px] text-[#16141f]"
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
                        className="rounded-full px-4 py-2 font-medium"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {booking.status === "CANCELLED" && booking.cancellationReason && (
              <p className="text-[12.5px] text-[#7c788b]">
                Cancellation reason: {booking.cancellationReason}
              </p>
            )}
          </div>
        </section>

        <aside className="space-y-4 lg:col-span-5">
          <section className="sw-card overflow-hidden">
            <div className="border-b border-[#edeaf1] px-5 py-4">
              <h2 className="text-[15px] font-semibold text-[#16141f]">
                Scheduled Email Reminders
              </h2>
            </div>
            {reminders.length === 0 ? (
              <p className="p-5 text-[12.5px] text-[#7c788b]">
                No email reminders are scheduled yet.
              </p>
            ) : (
              <div className="divide-y divide-[#edeaf1] text-[12.5px]">
                {reminders.map((r) => (
                  <div key={r.id} className="px-5 py-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#16141f]">
                        {reminderTypeLabel(r.type)}
                      </span>
                      <span className="rounded-full bg-[#f5f3f7] px-2.5 py-0.5 text-[11px] font-medium text-[#5c5969]">
                        {reminderStatusLabel(r.status)}
                      </span>
                    </div>
                    <p className="mt-1 font-mono-num text-[11.5px] text-[#7c788b]">
                      {DateTime.fromISO(r.scheduledForIso, {
                        zone: business.timezone,
                      }).toFormat("MMM d, h:mm a")}
                    </p>
                    {r.deliveryNote && (
                      <p className="mt-1 text-[11.5px] text-[#7c788b]">{r.deliveryNote}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          <div className="sw-card p-5 text-center">
            <p className="text-[12.5px] text-[#7c788b]">
              Need another appointment at {business.name}?
            </p>
            <Link
              href={`/b/${business.slug}`}
              className="mt-3 inline-flex w-full items-center justify-center rounded-full bg-[#f5f3f7] px-4 py-2.5 text-[13px] font-medium text-[#16141f] transition-all duration-300 ease-out hover:bg-[#faf0f4] hover:text-[#ad4278]"
            >
              Back to {business.name} booking page
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
