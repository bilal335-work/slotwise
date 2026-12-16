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
      <div className="mx-auto max-w-2xl overflow-hidden rounded-[6px] border border-line bg-surface">
        <div className="bg-teal px-6 py-5 text-on-teal sm:px-8">
          <div className="flex items-start gap-3">
            <CheckCircle2
              className="mt-0.5 h-6 w-6 shrink-0 text-on-teal"
              aria-hidden="true"
            />
            <div>
              <p className="font-mono-num text-[11px] font-medium uppercase tracking-[0.14em] text-on-teal/80">
                Appointment Confirmed
              </p>
              <h2 className="font-display mt-1 text-3xl tracking-tight text-on-teal">
                You&apos;re booked at {business.name}
              </h2>
            </div>
          </div>
        </div>

        <div className="p-6 sm:p-8">
          <dl className="grid gap-4 border-b border-line pb-6 text-sm sm:grid-cols-2">
            <div>
              <dt className="font-mono-num text-[11px] uppercase tracking-wider text-ink-2">
                Service
              </dt>
              <dd className="mt-1 font-semibold text-ink">
                {confirmation.serviceName}
              </dd>
            </div>
            <div>
              <dt className="font-mono-num text-[11px] uppercase tracking-wider text-ink-2">
                With
              </dt>
              <dd className="mt-1 font-semibold text-ink">
                {confirmation.staffName}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="font-mono-num text-[11px] uppercase tracking-wider text-ink-2">
                When
              </dt>
              <dd className="mt-1 font-mono-num font-medium text-ink">
                {formattedWhen}
              </dd>
            </div>
            <div>
              <dt className="font-mono-num text-[11px] uppercase tracking-wider text-ink-2">
                Deposit
              </dt>
              <dd className="mt-1 font-mono-num font-semibold text-success">
                {formatMoney(confirmation.depositCents, business.currency)} (
                {confirmation.paymentProvider === "DEMO" ? "Demo Payment Mode" : "Stripe"})
              </dd>
            </div>
            <div>
              <dt className="font-mono-num text-[11px] uppercase tracking-wider text-ink-2">
                Reference
              </dt>
              <dd className="mt-1 font-mono-num text-xs text-ink-2">
                {confirmation.paymentReference}
              </dd>
            </div>
          </dl>

          <p className="mt-5 max-w-[65ch] text-sm leading-relaxed text-ink-2">
            A confirmation record has been logged in our demo email stub, and reminders are
            scheduled for 24 hours and 2 hours before your visit.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              href={`/manage/${confirmation.manageToken}`}
              className="inline-flex items-center rounded-[3px] bg-accent px-5 py-2.5 text-sm font-semibold text-surface transition hover:bg-accent-hover"
            >
              Open manage booking link
            </Link>
            <button
              type="button"
              onClick={() => {
                setConfirmation(null);
                setSelectedSlot(null);
              }}
              className="inline-flex items-center rounded-[3px] border border-ink bg-surface px-4 py-2.5 text-sm font-medium text-ink transition hover:bg-surface-2"
            >
              Book another slot
            </button>
          </div>
        </div>
      </div>
    );
  }

  const summaryRulerRows = [
    {
      tick: "01",
      label: "Service",
      value: selectedService?.name ?? "None selected",
      mono: false,
    },
    {
      tick: "02",
      label: "Staff",
      value: selectedStaffName,
      mono: false,
    },
    {
      tick: "03",
      label: "Date",
      value: selectedDate,
      mono: true,
    },
    {
      tick: "04",
      label: "Time",
      value: selectedSlot ? selectedSlot.localTimeLabel : "Pick a slot",
      mono: true,
      highlight: Boolean(selectedSlot),
    },
  ];

  return (
    <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
      {/* Left sticky summary rail (stacks on top on mobile) */}
      <aside className="min-w-0 overflow-hidden rounded-[6px] border border-teal bg-teal text-on-teal lg:sticky lg:top-6 lg:col-span-4">
        <div className="border-b border-on-teal/15 px-5 py-4">
          <p className="font-mono-num text-[11px] font-medium uppercase tracking-[0.14em] text-on-teal/75">
            Booking Summary
          </p>
          <h2 className="font-display mt-1 text-xl leading-tight text-on-teal">
            {business.name}
          </h2>
          <p className="mt-1 font-mono-num text-[11px] text-on-teal/70">
            {business.timezone}
          </p>
        </div>

        {/* Time ruler rail summary */}
        <div className="divide-y divide-on-teal/15">
          {summaryRulerRows.map((row) => (
            <div key={row.tick} className="flex items-stretch text-sm">
              <div className="relative flex w-12 shrink-0 items-center justify-center border-r border-on-teal/15 bg-teal-mid/45 font-mono-num text-[11px] text-on-teal/75">
                <span
                  className={`absolute -right-[1px] top-1/2 h-[1px] w-1.5 ${
                    row.highlight ? "bg-accent" : "bg-on-teal/45"
                  }`}
                  aria-hidden="true"
                />
                {row.tick}
              </div>
              <div className="flex flex-1 items-center justify-between gap-2 px-4 py-2.5 lg:py-3">
                <span className="inline-flex items-center gap-1.5 text-xs text-on-teal/75">
                  {row.label === "Date" && (
                    <Calendar className="h-3.5 w-3.5 text-on-teal/70" aria-hidden="true" />
                  )}
                  {row.label === "Time" && (
                    <Clock className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                  )}
                  {row.label}
                </span>
                <span
                  className={`text-right text-xs font-semibold ${
                    row.mono ? "font-mono-num" : ""
                  } ${row.highlight ? "text-accent-tint" : "text-on-teal"}`}
                >
                  {row.value}
                </span>
              </div>
            </div>
          ))}
        </div>

        {selectedService && (
          <dl className="space-y-2 border-t border-on-teal/15 bg-teal-mid/35 px-5 py-4 text-sm">
            <div className="flex justify-between gap-2">
              <dt className="text-on-teal/75">Service total</dt>
              <dd className="font-mono-num font-medium text-on-teal">
                {formatMoney(selectedService.priceCents, business.currency)}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="font-semibold text-accent-tint">Deposit due now</dt>
              <dd className="font-mono-num font-semibold text-accent-tint">
                {formatMoney(selectedService.depositCents, business.currency)}
              </dd>
            </div>
            <div className="hidden justify-between gap-2 text-xs text-on-teal/75 sm:flex">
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

        <div className="hidden border-t border-on-teal/15 px-5 py-4 text-xs leading-relaxed text-on-teal/85 lg:block">
          Free reschedule or deposit refund up to{" "}
          <span className="font-mono-num font-semibold text-on-teal">
            {business.cancellationWindowHours} hours
          </span>{" "}
          before your appointment. Later cancellations forfeit the deposit.
        </div>
      </aside>

      {/* Right step flow */}
      <div className="min-w-0 space-y-8 lg:col-span-8">
        <nav
          aria-label="Booking progress"
          className="overflow-hidden rounded-[6px] border border-line bg-surface"
        >
          <ol className="grid grid-cols-2 divide-y divide-line sm:grid-cols-4 sm:divide-x sm:divide-y-0">
            {progressSteps.map((step, index) => (
              <li
                key={step.key}
                aria-current={step.isCurrent ? "step" : undefined}
                className={`flex items-center gap-2.5 px-4 py-3 ${
                  index % 2 === 0 ? "border-r border-line sm:border-r-0" : ""
                } ${step.isCurrent ? "bg-surface-2" : ""}`}
              >
                <span
                  aria-hidden="true"
                  className={`font-mono-num flex h-5 w-5 shrink-0 items-center justify-center rounded-[3px] border text-[11px] font-semibold ${
                    step.done
                      ? "border-success bg-success text-surface"
                      : step.isCurrent
                        ? "border-accent bg-accent text-on-accent"
                        : "border-line bg-paper text-ink-2"
                  }`}
                >
                  {step.done ? <Check className="h-3 w-3" strokeWidth={2.5} /> : step.number}
                </span>
                <span
                  className={`truncate text-xs ${
                    step.isCurrent
                      ? "font-bold text-ink"
                      : step.done
                        ? "font-semibold text-ink"
                        : "font-medium text-ink-2"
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

        <section className="overflow-hidden rounded-[6px] border border-line bg-surface">
          <div className="flex items-center justify-between border-b border-line bg-paper px-5 py-3.5 sm:px-6">
            <h2 className="font-display text-lg tracking-tight text-ink">
              <span className="font-mono-num mr-2 text-xs font-semibold text-accent">
                01
              </span>
              Pick a service
            </h2>
            <span className="font-mono-num text-xs text-ink-2">
              {services.length} available
            </span>
          </div>

          <div className="divide-y divide-line">
            {services.map((service) => {
              const active = service.id === selectedServiceId;
              return (
                <button
                  key={service.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedServiceId(service.id)}
                  className={`flex w-full items-start justify-between gap-4 px-5 py-4 text-left transition sm:px-6 ${
                    active
                      ? " bg-surface-2/70"
                      : " bg-surface hover:bg-paper"
                  }`}
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <span
                      className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] border ${
                        active
                          ? "border-teal bg-teal text-on-teal"
                          : "border-line bg-paper"
                      }`}
                    >
                      {active && <Check className="h-3 w-3" strokeWidth={2.5} aria-hidden="true" />}
                    </span>
                    <div>
                      <p
                        className={`text-sm ${
                          active
                            ? "font-bold text-ink"
                            : "font-semibold text-ink"
                        }`}
                      >
                        {service.name}
                      </p>
                      {service.description && (
                        <p className="mt-1 max-w-[65ch] text-sm text-ink-2">
                          {service.description}
                        </p>
                      )}
                      <p className="mt-1.5 font-mono-num text-xs text-ink-2">
                        {formatDuration(service.durationMinutes)} ·{" "}
                        {formatMoney(service.depositCents, business.currency)} deposit to hold
                      </p>
                    </div>
                  </div>
                  <span className="font-mono-num shrink-0 text-right text-sm font-semibold tabular-nums text-ink">
                    {formatMoney(service.priceCents, business.currency)}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="rounded-[6px] border border-line bg-surface p-5 sm:p-6">
          <div className="flex items-center justify-between border-b border-line pb-3">
            <h2 className="font-display text-lg tracking-tight text-ink">
              <span className="font-mono-num mr-2 text-xs font-semibold text-accent">
                02
              </span>
              Choose staff
            </h2>
            <span className="text-xs text-ink-2">Specific person or first open</span>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              aria-pressed={selectedStaffId === "any"}
              onClick={() => setSelectedStaffId("any")}
              className={`rounded-[3px] border p-4 text-left transition ${
                selectedStaffId === "any"
                  ? "border-teal bg-surface-2/70"
                  : "border-line bg-surface hover:bg-paper"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-ink" aria-hidden="true" />
                  <span
                    className={`text-sm ${
                      selectedStaffId === "any"
                        ? "font-bold text-ink"
                        : "font-semibold text-ink"
                    }`}
                  >
                    First available
                  </span>
                </div>
                <span
                  className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] border ${
                    selectedStaffId === "any"
                      ? "border-teal bg-teal text-on-teal"
                      : "border-line bg-paper"
                  }`}
                >
                  {selectedStaffId === "any" && (
                    <Check className="h-3 w-3" strokeWidth={2.5} aria-hidden="true" />
                  )}
                </span>
              </div>
              <p className="mt-1.5 text-xs text-ink-2">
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
                  className={`rounded-[3px] border p-4 text-left transition ${
                    active
                      ? "border-teal bg-surface-2/70"
                      : "border-line bg-surface hover:bg-paper"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p
                        className={`text-sm ${
                          active
                            ? "font-bold text-ink"
                            : "font-semibold text-ink"
                        }`}
                      >
                        {member.name}
                      </p>
                      <p className="font-mono-num text-[11px] font-medium text-ink-2">
                        {member.roleTitle}
                      </p>
                    </div>
                    <span
                      className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] border ${
                        active
                          ? "border-teal bg-teal text-on-teal"
                          : "border-line bg-paper"
                      }`}
                    >
                      {active && (
                        <Check className="h-3 w-3" strokeWidth={2.5} aria-hidden="true" />
                      )}
                    </span>
                  </div>
                  {member.bio && (
                    <p className="mt-1.5 text-xs text-ink-2">{member.bio}</p>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        <section className="rounded-[6px] border border-line bg-surface p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
            <h2 className="font-display text-lg tracking-tight text-ink">
              <span className="font-mono-num mr-2 text-xs font-semibold text-accent">
                03
              </span>
              Pick date &amp; time
            </h2>
            <span className="font-mono-num text-xs text-ink-2">
              Timezone: {business.timezone}
            </span>
          </div>

          <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex min-w-0 flex-1 gap-2 overflow-x-auto pb-1">
              {dateStrip.map((d) => {
                const active = d.iso === selectedDate;
                return (
                  <button
                    key={d.iso}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedDate(d.iso)}
                    className={`flex min-w-[64px] shrink-0 flex-col items-center rounded-[3px] border px-2.5 py-2 text-center transition ${
                      active
                        ? "border-teal border-b-2 border-b-[var(--accent)] bg-teal font-semibold text-on-teal"
                        : "border-line bg-paper text-ink hover:border-ink"
                    }`}
                  >
                    <span className="font-mono-num text-[10px] font-medium uppercase tracking-wider opacity-75">
                      {d.dow}
                    </span>
                    <span className="my-0.5 font-mono-num text-lg font-bold leading-none tabular-nums">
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
                className="mb-1 block font-mono-num text-[11px] font-medium uppercase tracking-[0.12em] text-ink-2"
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
                className="w-full rounded-[3px] border border-line bg-paper px-3 py-2 font-mono-num text-xs text-ink focus:border-ink sm:w-auto"
              />
            </div>
          </div>

          <div className="mt-6 min-h-[132px] border-t border-line pt-5">
            <span className="sr-only" role="status" aria-live="polite">
              {loadingSlots ? "Checking live openings..." : ""}
            </span>
            {loadingSlots ? (
              <SlotsSkeleton />
            ) : slotsError ? (
              <div
                role="alert"
                className="rounded-[3px] border border-danger/35 bg-danger/10 px-4 py-3 text-sm text-danger"
              >
                <p className="font-semibold">Openings failed to load.</p>
                <p className="mt-0.5">{slotsError} Your picks above are kept.</p>
                <button
                  type="button"
                  onClick={() => setSlotsRetry((v) => v + 1)}
                  className="mt-2 rounded-[3px] border border-danger bg-surface px-3 py-1.5 text-xs font-semibold text-danger transition hover:bg-surface-2"
                >
                  Try loading openings again
                </button>
              </div>
            ) : groupedSlots.length === 0 ? (
              <div
                key={`${selectedDate}-${selectedStaffId}-${selectedServiceId}-empty`}
                className="slotwise-reveal rounded-[3px] border border-line bg-paper p-5 text-sm text-ink-2"
              >
                No open slots left on{" "}
                <span className="font-mono-num font-medium text-ink">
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
                    <p className="mb-2 font-mono-num text-[11px] font-medium uppercase tracking-[0.14em] text-ink-2">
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
                            className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-[3px] border px-2 py-2.5 font-mono-num text-xs transition disabled:cursor-not-allowed disabled:opacity-40 disabled:line-through ${
                              isPicked
                                ? "border-accent bg-accent font-semibold text-surface"
                                : "border-line bg-paper font-medium text-ink hover:border-ink hover:bg-surface-2"
                            }`}
                          >
                            {isPicked && (
                              <Check
                                className="h-3.5 w-3.5 shrink-0"
                                strokeWidth={2.5}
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

        <section className="rounded-[6px] border border-line bg-surface p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
            <h2 className="font-display text-lg tracking-tight text-ink">
              <span className="font-mono-num mr-2 text-xs font-semibold text-accent">
                04
              </span>
              Your details &amp; deposit
            </h2>
            <span className="rounded-full border border-line bg-surface-2 px-2.5 py-0.5 font-mono-num text-[11px] font-medium text-ink-2">
              {paymentModeLabel}
            </span>
          </div>

          <form onSubmit={handleConfirmBooking} noValidate className="mt-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  className="block text-sm font-medium text-ink"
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
                  className={`mt-1.5 w-full rounded-[3px] border bg-surface px-3 py-2 text-sm text-ink focus:border-ink ${
                    nameError ? "border-danger" : "border-line"
                  }`}
                />
                {nameError && (
                  <p id="customerName-error" className="mt-1 text-xs text-danger">
                    {nameError}
                  </p>
                )}
              </div>
              <div>
                <label
                  className="block text-sm font-medium text-ink"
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
                  className={`mt-1.5 w-full rounded-[3px] border bg-surface px-3 py-2 text-sm text-ink focus:border-ink ${
                    emailError ? "border-danger" : "border-line"
                  }`}
                />
                {emailError && (
                  <p id="customerEmail-error" className="mt-1 text-xs text-danger">
                    {emailError}
                  </p>
                )}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  className="block text-sm font-medium text-ink"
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
                  className="mt-1.5 w-full rounded-[3px] border border-line bg-surface px-3 py-2 font-mono-num text-sm text-ink focus:border-ink"
                />
              </div>
              <div>
                <label
                  className="block text-sm font-medium text-ink"
                  htmlFor="bookingNotes"
                >
                  Notes for the shop (optional)
                </label>
                <input
                  id="bookingNotes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Anything your barber should know"
                  className="mt-1.5 w-full rounded-[3px] border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-ink"
                />
              </div>
            </div>

            <div className="rounded-[3px] border border-line bg-surface-2 p-4 text-sm">
              <div className="flex items-center gap-2 font-semibold text-ink">
                <CreditCard className="h-4 w-4 text-ink" aria-hidden="true" />
                <span>
                  {stripeEnabled ? "Stripe Test Mode Deposit" : "Demo Payment Mode"}
                </span>
              </div>
              <p className="mt-1 max-w-[65ch] text-xs leading-relaxed text-ink-2">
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
                className="rounded-[3px] border border-danger/35 bg-danger/10 px-3 py-2 text-sm text-danger"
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
                className={`relative w-full overflow-hidden rounded-[3px] bg-accent px-5 py-3 text-sm font-semibold text-on-accent transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                  submitting
                    ? "cursor-wait"
                    : "hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
                }`}
              >
                {submitting && (
                  <span
                    aria-hidden="true"
                    className="slotwise-progress-sheen pointer-events-none absolute inset-0 border-b-2 border-surface"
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
              <p id="booking-submit-hint" className="mt-2 font-mono-num text-xs text-ink-2">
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
    </div>
  );
}
