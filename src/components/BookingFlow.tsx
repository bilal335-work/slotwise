"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { DateTime } from "luxon";
import { Calendar, Check, CheckCircle2, Clock, CreditCard, User } from "lucide-react";
import { formatDuration, formatMoney } from "@/lib/format";
import { SlotsSkeleton } from "@/components/SlotsSkeleton";

const EMAIL_SHAPE_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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
  const [slotsRetry, setSlotsRetry] = useState(0);
  const [selectedSlot, setSelectedSlot] = useState<AvailableSlot | null>(null);

  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [nameError, setNameError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<ConfirmationPayload | null>(null);

  const isNameEntered = customerName.trim().length > 0;
  const isEmailValid = EMAIL_SHAPE_REGEX.test(customerEmail.trim());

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
  }, [business.slug, selectedServiceId, selectedStaffId, selectedDate, slotsRetry]);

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

  const progressSteps = useMemo(() => {
    const raw = [
      { key: "service", label: "Service", done: Boolean(selectedService) },
      { key: "staff", label: "Staff", done: Boolean(selectedStaffId) },
      { key: "datetime", label: "Date and time", done: Boolean(selectedSlot) },
      { key: "details", label: "Details", done: isNameEntered && isEmailValid },
    ];
    const currentIndex = raw.findIndex((step) => !step.done);
    return raw.map((step, index) => ({
      ...step,
      number: String(index + 1).padStart(2, "0"),
      isCurrent: index === currentIndex,
    }));
  }, [selectedService, selectedStaffId, selectedSlot, isNameEntered, isEmailValid]);

  const missingRequirements = useMemo(() => {
    const items: string[] = [];
    if (!selectedService) items.push("pick a service");
    if (!selectedSlot) items.push("pick a time slot");
    if (!isNameEntered) items.push("add name");
    if (!isEmailValid) items.push("add email");
    return items;
  }, [selectedService, selectedSlot, isNameEntered, isEmailValid]);

  async function handleConfirmBooking(e: React.FormEvent) {
    e.preventDefault();

    let hasFieldError = false;
    if (!customerName.trim()) {
      setNameError("Add your name so the shop knows who the booking is for.");
      hasFieldError = true;
    } else {
      setNameError(null);
    }

    if (!EMAIL_SHAPE_REGEX.test(customerEmail.trim())) {
      setEmailError(
        "That email looks incomplete. Check it and try again, the manage link goes there."
      );
      hasFieldError = true;
    } else {
      setEmailError(null);
    }

    if (!selectedService || !selectedSlot) {
      setSubmitError("Please choose a service, date, and time first.");
      return;
    }

    if (hasFieldError) {
      setSubmitError(null);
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
      <div className="mx-auto max-w-2xl rounded-sm border border-[#2e5e4e]/35 border-t-2 border-t-[#2e5e4e] bg-[#ffffff] p-6 sm:p-8">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-[#2e5e4e]" />
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#2e5e4e]">
              Appointment Confirmed
            </p>
            <h2 className="font-display mt-1 text-3xl font-extrabold tracking-tight text-[#241419]">
              You&apos;re booked at {business.name}
            </h2>
          </div>
        </div>

        <dl className="mt-6 grid gap-4 border-y border-[#e2d7cf] py-5 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-[11px] uppercase tracking-wider text-[#6f5f63]">
              Service
            </dt>
            <dd className="mt-1 font-semibold text-[#241419]">
              {confirmation.serviceName}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] uppercase tracking-wider text-[#6f5f63]">With</dt>
            <dd className="mt-1 font-semibold text-[#241419]">
              {confirmation.staffName}
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-[11px] uppercase tracking-wider text-[#6f5f63]">When</dt>
            <dd className="mt-1 font-mono-num font-medium text-[#241419]">
              {formattedWhen}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] uppercase tracking-wider text-[#6f5f63]">
              Deposit
            </dt>
            <dd className="mt-1 font-mono-num font-medium text-[#2e5e4e]">
              {formatMoney(confirmation.depositCents, business.currency)} (
              {confirmation.paymentProvider === "DEMO" ? "Demo Payment Mode" : "Stripe"})
            </dd>
          </div>
          <div>
            <dt className="text-[11px] uppercase tracking-wider text-[#6f5f63]">
              Reference
            </dt>
            <dd className="mt-1 font-mono-num text-xs text-[#6f5f63]">
              {confirmation.paymentReference}
            </dd>
          </div>
        </dl>

        <p className="mt-4 text-sm text-[#6f5f63]">
          A confirmation record has been logged in our demo email stub, and reminders are
          scheduled for 24 hours and 2 hours before your visit.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link
            href={`/manage/${confirmation.manageToken}`}
            className="inline-flex items-center rounded-sm bg-[#5c1a24] px-5 py-2.5 text-sm font-semibold text-[#fbf9f6] transition hover:bg-[#47131c]"
          >
            Open manage booking link
          </Link>
          <button
            type="button"
            onClick={() => {
              setConfirmation(null);
              setSelectedSlot(null);
            }}
            className="inline-flex items-center rounded-sm border border-[#e2d7cf] bg-[#ffffff] px-4 py-2.5 text-sm font-medium text-[#241419] transition hover:bg-[#f4efe8]"
          >
            Book another slot
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
      <div className="min-w-0 space-y-8 lg:col-span-8">
        <nav
          aria-label="Booking progress"
          className="rounded-sm border border-[#e2d7cf] bg-[#ffffff]"
        >
          <ol className="grid grid-cols-2 divide-y divide-[#e2d7cf] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
            {progressSteps.map((step, index) => (
              <li
                key={step.key}
                aria-current={step.isCurrent ? "step" : undefined}
                className={`flex items-center gap-2.5 px-4 py-3 ${
                  index % 2 === 0 ? "border-r border-[#e2d7cf] sm:border-r-0" : ""
                } ${step.isCurrent ? "bg-[#f4efe8]/75" : ""}`}
              >
                <span
                  aria-hidden="true"
                  className={`font-mono-num flex h-5 w-5 shrink-0 items-center justify-center rounded-[2px] border text-[11px] font-semibold ${
                    step.done
                      ? "border-[#2e5e4e] bg-[#2e5e4e] text-[#fbf9f6]"
                      : step.isCurrent
                        ? "border-[#5c1a24] bg-[#5c1a24] text-[#fbf9f6]"
                        : "border-[#e2d7cf] bg-[#fbf9f6] text-[#6f5f63]"
                  }`}
                >
                  {step.done ? <Check className="h-3 w-3" strokeWidth={2.5} /> : step.number}
                </span>
                <span
                  className={`truncate text-xs font-medium ${
                    step.done || step.isCurrent ? "text-[#241419]" : "text-[#6f5f63]"
                  }`}
                >
                  {step.label}
                </span>
                <span className="sr-only">
                  {step.done
                    ? " (completed)"
                    : step.isCurrent
                      ? " (current step)"
                      : " (remaining)"}
                </span>
              </li>
            ))}
          </ol>
        </nav>

        <section className="rounded-sm border border-[#e2d7cf] bg-[#ffffff]">
          <div className="flex items-center justify-between border-b border-[#e2d7cf] px-5 py-3.5 sm:px-6">
            <h2 className="font-display text-lg font-bold tracking-tight text-[#241419]">
              <span className="font-mono-num mr-2 text-xs text-[#5c1a24]">01</span>
              Pick a service
            </h2>
            <span className="font-mono-num text-xs text-[#6f5f63]">
              {services.length} available
            </span>
          </div>

          <div className="divide-y divide-[#e2d7cf]">
            {services.map((service) => {
              const active = service.id === selectedServiceId;
              return (
                <button
                  key={service.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedServiceId(service.id)}
                  className={`flex w-full items-start justify-between gap-4 border-l-[3px] px-5 py-4 text-left transition sm:px-6 ${
                    active
                      ? "border-l-[#5c1a24] bg-[#f4efe8]/70"
                      : "border-l-transparent bg-[#ffffff] hover:bg-[#fbf9f6]"
                  }`}
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <span
                      className={`mt-1 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[2px] border ${
                        active
                          ? "border-[#5c1a24] bg-[#5c1a24]"
                          : "border-[#e2d7cf] bg-[#fbf9f6]"
                      }`}
                    >
                      {active && (
                        <span className="h-1.5 w-1.5 bg-[#b08a3c]" aria-hidden="true" />
                      )}
                    </span>
                    <div>
                      <p className="font-semibold text-[#241419]">{service.name}</p>
                      {service.description && (
                        <p className="mt-0.5 text-sm text-[#6f5f63]">
                          {service.description}
                        </p>
                      )}
                      <p className="mt-1 font-mono-num text-xs text-[#6f5f63]">
                        {formatDuration(service.durationMinutes)} ·{" "}
                        {formatMoney(service.depositCents, business.currency)} deposit to hold
                      </p>
                    </div>
                  </div>
                  <span className="font-mono-num shrink-0 text-right text-sm font-semibold tabular-nums text-[#241419]">
                    {formatMoney(service.priceCents, business.currency)}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="rounded-sm border border-[#e2d7cf] bg-[#ffffff] p-5 sm:p-6">
          <div className="flex items-center justify-between border-b border-[#e2d7cf] pb-3">
            <h2 className="font-display text-lg font-bold tracking-tight text-[#241419]">
              <span className="font-mono-num mr-2 text-xs text-[#5c1a24]">02</span>
              Choose staff
            </h2>
            <span className="text-xs text-[#6f5f63]">Specific person or first open</span>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              aria-pressed={selectedStaffId === "any"}
              onClick={() => setSelectedStaffId("any")}
              className={`rounded-sm border p-3.5 text-left transition ${
                selectedStaffId === "any"
                  ? "border-[#5c1a24] border-l-[3px] bg-[#f4efe8]"
                  : "border-[#e2d7cf] bg-[#ffffff] hover:bg-[#fbf9f6]"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-[#5c1a24]" />
                  <span className="text-sm font-semibold text-[#241419]">
                    First available
                  </span>
                </div>
                <span
                  className={`mt-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[2px] border ${
                    selectedStaffId === "any"
                      ? "border-[#5c1a24] bg-[#5c1a24]"
                      : "border-[#e2d7cf] bg-[#fbf9f6]"
                  }`}
                >
                  {selectedStaffId === "any" && (
                    <span className="h-1.5 w-1.5 bg-[#b08a3c]" aria-hidden="true" />
                  )}
                </span>
              </div>
              <p className="mt-1 text-xs text-[#6f5f63]">
                See every open time across the whole team.
              </p>
            </button>

            {staff.map((member) => {
              const active = selectedStaffId === member.id;
              return (
                <button
                  key={member.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedStaffId(member.id)}
                  className={`rounded-sm border p-3.5 text-left transition ${
                    active
                      ? "border-[#5c1a24] border-l-[3px] bg-[#f4efe8]"
                      : "border-[#e2d7cf] bg-[#ffffff] hover:bg-[#fbf9f6]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-[#241419]">{member.name}</p>
                      <p className="text-xs font-medium text-[#5c1a24]">{member.roleTitle}</p>
                    </div>
                    <span
                      className={`mt-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[2px] border ${
                        active
                          ? "border-[#5c1a24] bg-[#5c1a24]"
                          : "border-[#e2d7cf] bg-[#fbf9f6]"
                      }`}
                    >
                      {active && (
                        <span className="h-1.5 w-1.5 bg-[#b08a3c]" aria-hidden="true" />
                      )}
                    </span>
                  </div>
                  {member.bio && (
                    <p className="mt-1 text-xs text-[#6f5f63]">{member.bio}</p>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        <section className="rounded-sm border border-[#e2d7cf] bg-[#ffffff] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e2d7cf] pb-3">
            <h2 className="font-display text-lg font-bold tracking-tight text-[#241419]">
              <span className="font-mono-num mr-2 text-xs text-[#5c1a24]">03</span>
              Pick date &amp; time
            </h2>
            <span className="font-mono-num text-xs text-[#6f5f63]">
              Timezone: {business.timezone}
            </span>
          </div>

          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto pb-1">
              {dateStrip.map((d) => {
                const active = d.iso === selectedDate;
                return (
                  <button
                    key={d.iso}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedDate(d.iso)}
                    className={`flex min-w-[64px] shrink-0 flex-col items-center rounded-sm border px-2.5 py-2 text-center transition ${
                      active
                        ? "border-[#5c1a24] border-b-2 border-b-[#b08a3c] bg-[#5c1a24] text-[#fbf9f6]"
                        : "border-[#e2d7cf] bg-[#fbf9f6] text-[#241419] hover:border-[#5c1a24]"
                    }`}
                  >
                    <span className="text-[10px] font-semibold uppercase tracking-wider opacity-75">
                      {d.dow}
                    </span>
                    <span className="font-display my-0.5 text-2xl font-extrabold leading-none tracking-tight tabular-nums">
                      {d.day}
                    </span>
                    <span className="font-mono-num text-[10px] uppercase opacity-75">
                      {d.month}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="shrink-0">
              <label
                className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6f5f63]"
                htmlFor="booking-date-input"
              >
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
                className="w-full rounded-sm border border-[#e2d7cf] bg-[#fbf9f6] px-3 py-2 font-mono-num text-xs text-[#241419] focus:border-[#5c1a24] focus:outline-none sm:w-auto"
              />
            </div>
          </div>

          <div className="mt-5 min-h-[132px] border-t border-[#e2d7cf] pt-5">
            <span className="sr-only" role="status" aria-live="polite">
              {loadingSlots ? "Checking live openings..." : ""}
            </span>
            {loadingSlots ? (
              <SlotsSkeleton />
            ) : slotsError ? (
              <div
                role="alert"
                className="rounded-[2px] border border-[#5c1a24]/30 bg-[#5c1a24]/10 px-3 py-3 text-sm text-[#5c1a24]"
              >
                <p className="font-semibold">Openings failed to load.</p>
                <p className="mt-0.5">{slotsError} Your picks above are kept.</p>
                <button
                  type="button"
                  onClick={() => setSlotsRetry((v) => v + 1)}
                  className="mt-2 rounded-[2px] border border-[#5c1a24] bg-[#ffffff] px-3 py-1.5 text-xs font-semibold text-[#5c1a24] transition hover:bg-[#f4efe8]"
                >
                  Try loading openings again
                </button>
              </div>
            ) : groupedSlots.length === 0 ? (
              <div
                key={`${selectedDate}-${selectedStaffId}-${selectedServiceId}-empty`}
                className="slotwise-reveal rounded-sm border border-[#e2d7cf] bg-[#fbf9f6] p-5 text-sm text-[#6f5f63]"
              >
                No open slots left on{" "}
                <span className="font-mono-num font-medium text-[#241419]">
                  {selectedDate}
                </span>
                . Try another day or choose &ldquo;First available&rdquo; above.
              </div>
            ) : (
              <div
                key={`${selectedDate}-${selectedStaffId}-${selectedServiceId}`}
                className="slotwise-reveal space-y-5"
              >
                {groupedSlots.map((group) => (
                  <div key={group.label}>
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6f5f63]">
                      {group.label}
                    </p>
                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
                      {group.items.map((slot) => {
                        const isPicked = selectedSlot?.startAt === slot.startAt;
                        return (
                          <button
                            key={slot.startAt}
                            type="button"
                            aria-pressed={isPicked}
                            disabled={submitting}
                            onClick={() => setSelectedSlot(slot)}
                            className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-[2px] border px-2 py-2.5 font-mono-num text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-40 disabled:line-through ${
                              isPicked
                                ? "border-[#5c1a24] bg-[#5c1a24] text-[#fbf9f6]"
                                : "border-[#e2d7cf] bg-[#fbf9f6] text-[#241419] hover:border-[#5c1a24]"
                            }`}
                          >
                            {isPicked && (
                              <span
                                className="h-1.5 w-1.5 shrink-0 bg-[#b08a3c]"
                                aria-hidden="true"
                              />
                            )}
                            <span>{slot.localTimeLabel}</span>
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

        <section className="rounded-sm border border-[#e2d7cf] bg-[#ffffff] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e2d7cf] pb-3">
            <h2 className="font-display text-lg font-bold tracking-tight text-[#241419]">
              <span className="font-mono-num mr-2 text-xs text-[#5c1a24]">04</span>
              Your details &amp; deposit
            </h2>
            <span className="rounded-[2px] border border-[#e2d7cf] bg-[#f4efe8] px-2 py-0.5 font-mono-num text-[11px] font-medium text-[#6f5f63]">
              {paymentModeLabel}
            </span>
          </div>

          <form onSubmit={handleConfirmBooking} noValidate className="mt-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  className="block text-sm font-medium text-[#241419]"
                  htmlFor="customerName"
                >
                  Full name
                </label>
                <input
                  id="customerName"
                  required
                  value={customerName}
                  aria-invalid={nameError ? true : undefined}
                  aria-describedby={nameError ? "customerName-error" : undefined}
                  autoComplete="name"
                  onChange={(e) => {
                    setCustomerName(e.target.value);
                    if (nameError) setNameError(null);
                  }}
                  onBlur={() => {
                    if (customerName && !customerName.trim()) {
                      setNameError("Add your name so the shop knows who the booking is for.");
                    }
                  }}
                  placeholder="Jordan Alvarez"
                  className={`mt-1.5 w-full rounded-sm border bg-[#ffffff] px-3 py-2 text-sm text-[#241419] focus:border-[#5c1a24] focus:outline-none ${
                    nameError ? "border-[#5c1a24]" : "border-[#e2d7cf]"
                  }`}
                />
                {nameError && (
                  <p id="customerName-error" className="mt-1 text-xs text-[#5c1a24]">
                    {nameError}
                  </p>
                )}
              </div>
              <div>
                <label
                  className="block text-sm font-medium text-[#241419]"
                  htmlFor="customerEmail"
                >
                  Email for manage link
                </label>
                <input
                  id="customerEmail"
                  type="email"
                  required
                  value={customerEmail}
                  aria-invalid={emailError ? true : undefined}
                  aria-describedby={emailError ? "customerEmail-error" : undefined}
                  autoComplete="email"
                  inputMode="email"
                  onChange={(e) => {
                    setCustomerEmail(e.target.value);
                    if (emailError) setEmailError(null);
                  }}
                  onBlur={() => {
                    if (customerEmail.trim() && !EMAIL_SHAPE_REGEX.test(customerEmail.trim())) {
                      setEmailError(
                        "That email looks incomplete. Check it and try again, the manage link goes there."
                      );
                    }
                  }}
                  placeholder="jordan@fastmail.com"
                  className={`mt-1.5 w-full rounded-sm border bg-[#ffffff] px-3 py-2 text-sm text-[#241419] focus:border-[#5c1a24] focus:outline-none ${
                    emailError ? "border-[#5c1a24]" : "border-[#e2d7cf]"
                  }`}
                />
                {emailError && (
                  <p id="customerEmail-error" className="mt-1 text-xs text-[#5c1a24]">
                    {emailError}
                  </p>
                )}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  className="block text-sm font-medium text-[#241419]"
                  htmlFor="customerPhone"
                >
                  Phone (optional)
                </label>
                <input
                  id="customerPhone"
                  type="tel"
                  autoComplete="tel"
                  inputMode="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="(503) 555-0199"
                  className="mt-1.5 w-full rounded-sm border border-[#e2d7cf] bg-[#ffffff] px-3 py-2 text-sm text-[#241419] focus:border-[#5c1a24] focus:outline-none"
                />
              </div>
              <div>
                <label
                  className="block text-sm font-medium text-[#241419]"
                  htmlFor="bookingNotes"
                >
                  Notes for the shop (optional)
                </label>
                <input
                  id="bookingNotes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Anything your barber should know"
                  className="mt-1.5 w-full rounded-sm border border-[#e2d7cf] bg-[#ffffff] px-3 py-2 text-sm text-[#241419] focus:border-[#5c1a24] focus:outline-none"
                />
              </div>
            </div>

            <div className="rounded-sm border border-[#e2d7cf] bg-[#f4efe8] p-4 text-sm">
              <div className="flex items-center gap-2 font-semibold text-[#241419]">
                <CreditCard className="h-4 w-4 text-[#5c1a24]" />
                <span>
                  {stripeEnabled ? "Stripe Test Mode Deposit" : "Demo Payment Mode"}
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#6f5f63]">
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
              <p
                role="alert"
                className="rounded-[2px] border border-[#5c1a24]/30 bg-[#5c1a24]/10 px-3 py-2 text-sm text-[#5c1a24]"
              >
                {submitError}
              </p>
            )}

            <div>
              <button
                type="submit"
                disabled={submitting || !selectedSlot || !selectedService}
                aria-busy={submitting}
                aria-describedby="booking-submit-hint"
                className={`relative w-full overflow-hidden rounded-sm bg-[#5c1a24] px-5 py-3 text-sm font-semibold text-[#fbf9f6] transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5c1a24] ${
                  submitting
                    ? "cursor-wait"
                    : "hover:bg-[#47131c] disabled:cursor-not-allowed disabled:opacity-50"
                }`}
              >
                {submitting && (
                  <span
                    aria-hidden="true"
                    className="slotwise-progress-sheen pointer-events-none absolute inset-0 border-b-2 border-[#b08a3c]"
                  />
                )}
                <span className="relative z-10">
                  {submitting
                    ? "Locking slot & recording deposit..."
                    : selectedService && selectedSlot
                      ? `Confirm & hold ${formatMoney(selectedService.depositCents, business.currency)} deposit (${stripeEnabled ? "Stripe" : "Demo"})`
                      : "Pick a time slot above to continue"}
                </span>
              </button>
              <p id="booking-submit-hint" className="mt-2 text-xs text-[#6f5f63]">
                {submitting
                  ? "Locking your slot and recording the deposit."
                  : missingRequirements.length > 0
                    ? `Still needed: ${missingRequirements.join(", ")}.`
                    : "Ready to confirm and hold your slot."}
              </p>
            </div>
          </form>
        </section>
      </div>

      <aside className="rounded-sm border border-[#47131c] border-t-2 border-t-[#b08a3c] bg-[#5c1a24] p-6 text-[#fbf9f6] lg:sticky lg:top-6 min-w-0 lg:col-span-4">
        <p className="font-mono-num text-[11px] font-semibold uppercase tracking-[0.14em] text-[#b08a3c]">
          Booking Summary
        </p>
        <h3 className="font-display mt-1 text-xl font-extrabold tracking-tight text-[#fbf9f6]">
          {business.name}
        </h3>

        <dl className="mt-5 space-y-3 border-t border-[#fbf9f6]/15 pt-4 text-sm">
          <div className="flex justify-between gap-2">
            <dt className="text-[#f4efe8]/75">Service</dt>
            <dd className="text-right font-medium text-[#fbf9f6]">
              {selectedService?.name ?? "None selected"}
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-[#f4efe8]/75">Staff</dt>
            <dd className="text-right font-medium text-[#fbf9f6]">
              {selectedStaffName}
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="flex items-center gap-1.5 text-[#f4efe8]/75">
              <Calendar className="h-3.5 w-3.5 text-[#b08a3c]" /> Date
            </dt>
            <dd className="font-mono-num text-right font-medium text-[#fbf9f6]">
              {selectedDate}
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="flex items-center gap-1.5 text-[#f4efe8]/75">
              <Clock className="h-3.5 w-3.5 text-[#b08a3c]" /> Time
            </dt>
            <dd className="font-mono-num text-right font-medium text-[#fbf9f6]">
              {selectedSlot ? selectedSlot.localTimeLabel : "Pick a slot"}
            </dd>
          </div>
        </dl>

        {selectedService && (
          <dl className="mt-4 space-y-2 border-t border-[#fbf9f6]/15 pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-[#f4efe8]/75">Service total</dt>
              <dd className="font-mono-num font-medium text-[#fbf9f6]">
                {formatMoney(selectedService.priceCents, business.currency)}
              </dd>
            </div>
            <div className="flex justify-between text-[#b08a3c]">
              <dt className="font-semibold">Deposit due now</dt>
              <dd className="font-mono-num font-semibold">
                {formatMoney(selectedService.depositCents, business.currency)}
              </dd>
            </div>
            <div className="flex justify-between text-xs text-[#f4efe8]/75">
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

        <div className="mt-5 rounded-sm border border-[#fbf9f6]/20 bg-[#47131c] p-3 text-xs leading-relaxed text-[#f4efe8]/85">
          Free reschedule or deposit refund up to{" "}
          <span className="font-semibold text-[#fbf9f6]">
            {business.cancellationWindowHours} hours
          </span>{" "}
          before your appointment. Later cancellations forfeit the deposit.
        </div>
      </aside>
    </div>
  );
}
