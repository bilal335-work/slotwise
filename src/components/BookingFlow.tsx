"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { DateTime } from "luxon";
import { Calendar, CheckCircle2, Clock, CreditCard, User } from "lucide-react";
import { formatDuration, formatMoney } from "@/lib/format";

interface PublicService {
  id: string;
  name: string;
  description: string;
  durationMinutes: number;
  priceCents: number;
  depositCents: number;
}

interface PublicStaff {
  id: string;
  name: string;
  roleTitle: string;
  bio: string;
}

interface PublicBusiness {
  id: string;
  name: string;
  slug: string;
  category: string;
  description: string;
  address: string;
  phone: string;
  timezone: string;
  currency: string;
  bufferMinutes: number;
  minNoticeMinutes: number;
  maxAdvanceDays: number;
  cancellationWindowHours: number;
  isDemo: boolean;
}

interface AvailableSlot {
  startAt: string;
  endAt: string;
  localTimeLabel: string;
  localDate: string;
  availableStaffIds: string[];
}

interface ConfirmationPayload {
  id: string;
  manageToken: string;
  startAt: string;
  endAt: string;
  status: string;
  depositCents: number;
  depositStatus: string;
  paymentProvider: string;
  paymentReference: string;
  staffName: string;
  serviceName: string;
}

export function BookingFlow({
  business,
  services,
  staff,
  initialDate,
  paymentModeLabel,
  stripeEnabled,
}: {
  business: PublicBusiness;
  services: PublicService[];
  staff: PublicStaff[];
  initialDate: string;
  paymentModeLabel: string;
  stripeEnabled: boolean;
}) {
  const [selectedServiceId, setSelectedServiceId] = useState<string>(services[0]?.id ?? "");
  const [selectedStaffId, setSelectedStaffId] = useState<string>("any");
  const [selectedDate, setSelectedDate] = useState<string>(initialDate);
  const [slots, setSlots] = useState<AvailableSlot[]>([]);
  const [loadingSlots, setLoadingSlots] = useState<boolean>(false);
  const [slotsError, setSlotsError] = useState<string | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<AvailableSlot | null>(null);

  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [notes, setNotes] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<ConfirmationPayload | null>(null);

  const selectedService = useMemo(
    () => services.find((s) => s.id === selectedServiceId) ?? null,
    [services, selectedServiceId]
  );

  const selectedStaffName = useMemo(() => {
    if (selectedStaffId === "any") return "First available";
    return staff.find((s) => s.id === selectedStaffId)?.name ?? "Any staff";
  }, [staff, selectedStaffId]);

  const dateStrip = useMemo(() => {
    const start = DateTime.fromISO(initialDate, { zone: business.timezone });
    return Array.from({ length: Math.min(14, business.maxAdvanceDays + 1) }, (_, idx) => {
      const dt = start.plus({ days: idx });
      return {
        iso: dt.toISODate()!,
        dow: dt.toFormat("EEE"),
        day: dt.toFormat("d"),
        month: dt.toFormat("MMM"),
      };
    });
  }, [initialDate, business.timezone, business.maxAdvanceDays]);

  const maxDateIso = useMemo(() => {
    return (
      DateTime.fromISO(initialDate, { zone: business.timezone })
        .plus({ days: business.maxAdvanceDays })
        .toISODate() ?? initialDate
    );
  }, [initialDate, business.timezone, business.maxAdvanceDays]);

  useEffect(() => {
    if (!selectedServiceId || !selectedDate) return;
    let active = true;

    async function fetchSlots() {
      setLoadingSlots(true);
      setSlotsError(null);
      setSelectedSlot(null);
      try {
        const qs = new URLSearchParams({
          serviceId: selectedServiceId,
          staffId: selectedStaffId,
          date: selectedDate,
        });
        const res = await fetch(
          `/api/public/business/${business.slug}/availability?${qs.toString()}`
        );
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          setSlotsError(data.error ?? "Could not load openings.");
          setSlots([]);
        } else {
          setSlots(data.slots ?? []);
        }
      } catch {
        if (active) {
          setSlotsError("Network error loading openings.");
          setSlots([]);
        }
      } finally {
        if (active) setLoadingSlots(false);
      }
    }

    fetchSlots();
    return () => {
      active = false;
    };
  }, [business.slug, selectedServiceId, selectedStaffId, selectedDate]);

  const groupedSlots = useMemo(() => {
    const morning: AvailableSlot[] = [];
    const afternoon: AvailableSlot[] = [];
    const evening: AvailableSlot[] = [];

    for (const slot of slots) {
      const hour = DateTime.fromISO(slot.startAt, { zone: business.timezone }).hour;
      if (hour < 12) morning.push(slot);
      else if (hour < 17) afternoon.push(slot);
      else evening.push(slot);
    }

    return [
      { label: "Morning", items: morning },
      { label: "Afternoon", items: afternoon },
      { label: "Evening", items: evening },
    ].filter((group) => group.items.length > 0);
  }, [slots, business.timezone]);

  async function handleConfirmBooking(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedService || !selectedSlot) {
      setSubmitError("Please choose a service, date, and time first.");
      return;
    }

    setSubmitError(null);
    setSubmitting(true);

    try {
      const res = await fetch(`/api/public/business/${business.slug}/bookings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceId: selectedService.id,
          staffId: selectedStaffId,
          startAt: selectedSlot.startAt,
          customerName,
          customerEmail,
          customerPhone,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSubmitError(data.error ?? "Could not confirm your booking.");
        setSubmitting(false);
        return;
      }

      setConfirmation(data.booking);
      setSubmitting(false);
    } catch {
      setSubmitError("Network error submitting your booking.");
      setSubmitting(false);
    }
  }

  if (confirmation) {
    const formattedWhen = DateTime.fromISO(confirmation.startAt, {
      zone: business.timezone,
    }).toFormat("EEEE, MMMM d, yyyy 'at' h:mm a ZZZZ");

    return (
      <div className="mx-auto max-w-2xl rounded-lg border border-[#214e3e]/30 bg-[#fffdf9] p-8">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-[#214e3e]" />
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#214e3e]">
              Appointment Confirmed
            </p>
            <h2 className="font-display mt-1 text-3xl font-semibold">
              You&apos;re booked at {business.name}
            </h2>
          </div>
        </div>

        <dl className="mt-6 grid gap-4 border-y border-[#ddd5c7] py-5 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs uppercase tracking-wider text-[#57534e]">Service</dt>
            <dd className="mt-1 font-medium">{confirmation.serviceName}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wider text-[#57534e]">With</dt>
            <dd className="mt-1 font-medium">{confirmation.staffName}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-xs uppercase tracking-wider text-[#57534e]">When</dt>
            <dd className="mt-1 font-mono-num font-medium">{formattedWhen}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wider text-[#57534e]">Deposit</dt>
            <dd className="mt-1 font-medium">
              {formatMoney(confirmation.depositCents, business.currency)} (
              {confirmation.paymentProvider === "DEMO" ? "Demo Payment Mode" : "Stripe"})
            </dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wider text-[#57534e]">Reference</dt>
            <dd className="mt-1 font-mono-num text-xs text-[#57534e]">
              {confirmation.paymentReference}
            </dd>
          </div>
        </dl>

        <p className="mt-4 text-sm text-[#57534e]">
          A confirmation record has been logged in our demo email stub, and reminders are
          scheduled for 24 hours and 2 hours before your visit.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link
            href={`/manage/${confirmation.manageToken}`}
            className="inline-flex items-center rounded-md bg-[#a84225] px-5 py-2.5 text-sm font-semibold text-[#fffdf9] transition hover:bg-[#8c351d]"
          >
            Open manage booking link
          </Link>
          <button
            type="button"
            onClick={() => {
              setConfirmation(null);
              setSelectedSlot(null);
            }}
            className="inline-flex items-center rounded-md border border-[#ddd5c7] bg-[#fffdf9] px-4 py-2.5 text-sm font-medium text-[#1c1917] transition hover:bg-[#f2ece1]"
          >
            Book another slot
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
      <div className="space-y-8 lg:col-span-8">
        <section className="rounded-lg border border-[#ddd5c7] bg-[#fffdf9] p-6">
          <div className="flex items-center justify-between border-b border-[#ddd5c7] pb-3">
            <h2 className="font-display text-xl font-semibold">1. Pick a service</h2>
            <span className="text-xs text-[#57534e]">{services.length} available</span>
          </div>

          <div className="mt-4 divide-y divide-[#eee7db]">
            {services.map((service) => {
              const active = service.id === selectedServiceId;
              return (
                <button
                  key={service.id}
                  type="button"
                  onClick={() => setSelectedServiceId(service.id)}
                  className={`flex w-full items-start justify-between gap-4 rounded-md px-3 py-3.5 text-left transition ${
                    active ? "bg-[#f2ece1]" : "hover:bg-[#faf6ef]"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={`mt-1 h-4 w-4 shrink-0 rounded-full border ${
                        active
                          ? "border-[#a84225] bg-[#a84225] ring-2 ring-[#a84225]/25 ring-offset-2"
                          : "border-[#a8a29e]"
                      }`}
                    />
                    <div>
                      <p className="font-medium text-[#1c1917]">{service.name}</p>
                      {service.description && (
                        <p className="mt-0.5 text-sm text-[#57534e]">
                          {service.description}
                        </p>
                      )}
                      <p className="mt-1 text-xs text-[#57534e]">
                        {formatDuration(service.durationMinutes)} ·{" "}
                        {formatMoney(service.depositCents, business.currency)} deposit to hold
                      </p>
                    </div>
                  </div>
                  <span className="font-mono-num shrink-0 text-sm font-semibold text-[#1c1917]">
                    {formatMoney(service.priceCents, business.currency)}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="rounded-lg border border-[#ddd5c7] bg-[#fffdf9] p-6">
          <div className="flex items-center justify-between border-b border-[#ddd5c7] pb-3">
            <h2 className="font-display text-xl font-semibold">2. Choose staff</h2>
            <span className="text-xs text-[#57534e]">Specific person or first open</span>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setSelectedStaffId("any")}
              className={`rounded-md border p-3.5 text-left transition ${
                selectedStaffId === "any"
                  ? "border-[#a84225] bg-[#f2ece1]"
                  : "border-[#ddd5c7] bg-[#fffdf9] hover:bg-[#faf6ef]"
              }`}
            >
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-[#a84225]" />
                <span className="text-sm font-semibold">First available</span>
              </div>
              <p className="mt-1 text-xs text-[#57534e]">
                See every open time across the whole team.
              </p>
            </button>

            {staff.map((member) => {
              const active = selectedStaffId === member.id;
              return (
                <button
                  key={member.id}
                  type="button"
                  onClick={() => setSelectedStaffId(member.id)}
                  className={`rounded-md border p-3.5 text-left transition ${
                    active
                      ? "border-[#a84225] bg-[#f2ece1]"
                      : "border-[#ddd5c7] bg-[#fffdf9] hover:bg-[#faf6ef]"
                  }`}
                >
                  <p className="text-sm font-semibold text-[#1c1917]">{member.name}</p>
                  <p className="text-xs font-medium text-[#a84225]">{member.roleTitle}</p>
                  {member.bio && (
                    <p className="mt-1 text-xs text-[#57534e]">{member.bio}</p>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        <section className="rounded-lg border border-[#ddd5c7] bg-[#fffdf9] p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ddd5c7] pb-3">
            <h2 className="font-display text-xl font-semibold">3. Pick date &amp; time</h2>
            <span className="font-mono-num text-xs text-[#57534e]">
              Timezone: {business.timezone}
            </span>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-1 gap-2 overflow-x-auto pb-1">
              {dateStrip.map((d) => {
                const active = d.iso === selectedDate;
                return (
                  <button
                    key={d.iso}
                    type="button"
                    onClick={() => setSelectedDate(d.iso)}
                    className={`flex min-w-[68px] flex-col items-center rounded-md border px-2.5 py-2 text-center transition ${
                      active
                        ? "border-[#1c1917] bg-[#1c1917] text-[#faf6ef]"
                        : "border-[#ddd5c7] bg-[#fffdf9] text-[#1c1917] hover:bg-[#f2ece1]"
                    }`}
                  >
                    <span className="text-[11px] uppercase tracking-wider opacity-80">
                      {d.dow}
                    </span>
                    <span className="font-mono-num text-base font-semibold">{d.day}</span>
                    <span className="text-[11px] opacity-80">{d.month}</span>
                  </button>
                );
              })}
            </div>

            <div>
              <label className="sr-only" htmlFor="booking-date-input">
                Choose another date
              </label>
              <input
                id="booking-date-input"
                type="date"
                min={initialDate}
                max={maxDateIso}
                value={selectedDate}
                onChange={(e) => {
                  if (e.target.value) setSelectedDate(e.target.value);
                }}
                className="rounded-md border border-[#ddd5c7] bg-[#fffdf9] px-3 py-2 font-mono-num text-xs text-[#1c1917]"
              />
            </div>
          </div>

          <div className="mt-5">
            {loadingSlots ? (
              <p className="py-6 text-sm text-[#57534e]">Checking live openings...</p>
            ) : slotsError ? (
              <p className="rounded border border-[#a84225]/30 bg-[#a84225]/10 px-3 py-2 text-sm text-[#a84225]">
                {slotsError}
              </p>
            ) : groupedSlots.length === 0 ? (
              <div className="rounded-md border border-[#ddd5c7] bg-[#faf6ef] p-5 text-sm text-[#57534e]">
                No open slots left on{" "}
                <span className="font-medium text-[#1c1917]">{selectedDate}</span>. Try
                another day or choose &ldquo;First available&rdquo; above.
              </div>
            ) : (
              <div className="space-y-4">
                {groupedSlots.map((group) => (
                  <div key={group.label}>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#57534e]">
                      {group.label}
                    </p>
                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
                      {group.items.map((slot) => {
                        const isPicked = selectedSlot?.startAt === slot.startAt;
                        return (
                          <button
                            key={slot.startAt}
                            type="button"
                            onClick={() => setSelectedSlot(slot)}
                            className={`rounded-md border px-2.5 py-2 font-mono-num text-xs font-medium transition ${
                              isPicked
                                ? "border-[#a84225] bg-[#a84225] text-[#fffdf9]"
                                : "border-[#ddd5c7] bg-[#fffdf9] text-[#1c1917] hover:border-[#1c1917]"
                            }`}
                          >
                            {slot.localTimeLabel}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="rounded-lg border border-[#ddd5c7] bg-[#fffdf9] p-6">
          <div className="flex items-center justify-between border-b border-[#ddd5c7] pb-3">
            <h2 className="font-display text-xl font-semibold">4. Your details &amp; deposit</h2>
            <span className="rounded border border-[#ddd5c7] bg-[#f2ece1] px-2 py-0.5 text-xs font-medium text-[#57534e]">
              {paymentModeLabel}
            </span>
          </div>

          <form onSubmit={handleConfirmBooking} className="mt-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium" htmlFor="customerName">
                  Full name
                </label>
                <input
                  id="customerName"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Jordan Alvarez"
                  className="mt-1.5 w-full rounded-md border border-[#ddd5c7] bg-[#fffdf9] px-3 py-2 text-sm focus:border-[#1c1917] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium" htmlFor="customerEmail">
                  Email for manage link
                </label>
                <input
                  id="customerEmail"
                  type="email"
                  required
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="jordan@fastmail.com"
                  className="mt-1.5 w-full rounded-md border border-[#ddd5c7] bg-[#fffdf9] px-3 py-2 text-sm focus:border-[#1c1917] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium" htmlFor="customerPhone">
                  Phone (optional)
                </label>
                <input
                  id="customerPhone"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="(503) 555-0199"
                  className="mt-1.5 w-full rounded-md border border-[#ddd5c7] bg-[#fffdf9] px-3 py-2 text-sm focus:border-[#1c1917] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium" htmlFor="bookingNotes">
                  Notes for the shop (optional)
                </label>
                <input
                  id="bookingNotes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Anything your barber should know"
                  className="mt-1.5 w-full rounded-md border border-[#ddd5c7] bg-[#fffdf9] px-3 py-2 text-sm focus:border-[#1c1917] focus:outline-none"
                />
              </div>
            </div>

            <div className="rounded-md border border-[#ddd5c7] bg-[#f2ece1] p-4 text-sm">
              <div className="flex items-center gap-2 font-semibold text-[#1c1917]">
                <CreditCard className="h-4 w-4 text-[#a84225]" />
                <span>
                  {stripeEnabled ? "Stripe Test Mode Deposit" : "Demo Payment Mode"}
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#57534e]">
                {stripeEnabled
                  ? "Stripe test keys are active on this server."
                  : `No card is charged in demo mode. Submitting records a simulated ${
                      selectedService
                        ? formatMoney(selectedService.depositCents, business.currency)
                        : ""
                    } deposit hold so you can test booking, reminders, and cancellation rules.`}
              </p>
            </div>

            {submitError && (
              <p className="rounded border border-[#a84225]/30 bg-[#a84225]/10 px-3 py-2 text-sm text-[#a84225]">
                {submitError}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting || !selectedSlot || !selectedService}
              className="w-full rounded-md bg-[#a84225] px-5 py-3 text-sm font-semibold text-[#fffdf9] transition hover:bg-[#8c351d] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting
                ? "Locking slot & recording deposit..."
                : selectedService && selectedSlot
                  ? `Confirm & hold ${formatMoney(selectedService.depositCents, business.currency)} deposit (${stripeEnabled ? "Stripe" : "Demo"})`
                  : "Pick a time slot above to continue"}
            </button>
          </form>
        </section>
      </div>

      <aside className="rounded-lg border border-[#ddd5c7] bg-[#fffdf9] p-6 lg:sticky lg:top-6 lg:col-span-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#57534e]">
          Booking Summary
        </p>
        <h3 className="font-display mt-1 text-xl font-semibold">{business.name}</h3>

        <dl className="mt-5 space-y-3 border-t border-[#ddd5c7] pt-4 text-sm">
          <div className="flex justify-between gap-2">
            <dt className="text-[#57534e]">Service</dt>
            <dd className="text-right font-medium">
              {selectedService?.name ?? "None selected"}
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-[#57534e]">Staff</dt>
            <dd className="text-right font-medium">{selectedStaffName}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="flex items-center gap-1.5 text-[#57534e]">
              <Calendar className="h-3.5 w-3.5" /> Date
            </dt>
            <dd className="font-mono-num text-right font-medium">{selectedDate}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="flex items-center gap-1.5 text-[#57534e]">
              <Clock className="h-3.5 w-3.5" /> Time
            </dt>
            <dd className="font-mono-num text-right font-medium">
              {selectedSlot ? selectedSlot.localTimeLabel : "Pick a slot"}
            </dd>
          </div>
        </dl>

        {selectedService && (
          <dl className="mt-4 space-y-2 border-t border-[#ddd5c7] pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-[#57534e]">Service total</dt>
              <dd className="font-mono-num font-medium">
                {formatMoney(selectedService.priceCents, business.currency)}
              </dd>
            </div>
            <div className="flex justify-between text-[#a84225]">
              <dt className="font-medium">Deposit due now</dt>
              <dd className="font-mono-num font-semibold">
                {formatMoney(selectedService.depositCents, business.currency)}
              </dd>
            </div>
            <div className="flex justify-between text-xs text-[#57534e]">
              <dt>Remaining at shop</dt>
              <dd className="font-mono-num">
                {formatMoney(
                  Math.max(0, selectedService.priceCents - selectedService.depositCents),
                  business.currency
                )}
              </dd>
            </div>
          </dl>
        )}

        <div className="mt-5 rounded border border-[#ddd5c7] bg-[#faf6ef] p-3 text-xs leading-relaxed text-[#57534e]">
          Free reschedule or deposit refund up to{" "}
          <span className="font-semibold text-[#1c1917]">
            {business.cancellationWindowHours} hours
          </span>{" "}
          before your appointment. Later cancellations forfeit the deposit.
        </div>
      </aside>
    </div>
  );
}
