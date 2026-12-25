"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { DateTime } from "luxon";
import { Check, CheckCircle2, CreditCard, ExternalLink, User } from "lucide-react";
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
      { key: "datetime", label: "Date & time", done: Boolean(selectedSlot) },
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
      <div className="sw-card mx-auto max-w-2xl overflow-hidden">
        <div className="flex items-start gap-3.5 border-b border-[#edeaf1] bg-[#ecfdf5] px-6 py-5 sm:px-8">
          <CheckCircle2
            className="mt-0.5 h-6 w-6 shrink-0 text-[#16a34a]"
            aria-hidden="true"
          />
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-wider text-[#15803d]">
              Appointment Confirmed
            </p>
            <h2 className="mt-1 text-[22px] font-semibold tracking-[-0.02em] text-[#16141f]">
              You&apos;re booked at {business.name}
            </h2>
          </div>
        </div>

        <div className="p-6 sm:p-8">
          <dl className="grid gap-4 border-b border-[#edeaf1] pb-6 text-[13.5px] sm:grid-cols-2">
            <div>
              <dt className="text-[12px] font-medium text-[#7c788b]">Service</dt>
              <dd className="mt-1 font-semibold text-[#16141f]">
                {confirmation.serviceName}
              </dd>
            </div>
            <div>
              <dt className="text-[12px] font-medium text-[#7c788b]">With</dt>
              <dd className="mt-1 font-semibold text-[#16141f]">
                {confirmation.staffName}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-[12px] font-medium text-[#7c788b]">Scheduled time</dt>
              <dd className="mt-1 font-mono-num font-semibold text-[#ad4278]">
                {formattedWhen}
              </dd>
            </div>
            <div>
              <dt className="text-[12px] font-medium text-[#7c788b]">Deposit held</dt>
              <dd className="mt-1 font-mono-num font-bold text-[#15803d]">
                {formatMoney(confirmation.depositCents, business.currency)}
              </dd>
            </div>
            <div>
              <dt className="text-[12px] font-medium text-[#7c788b]">Reference</dt>
              <dd className="mt-1 font-mono-num text-[12px] text-[#7c788b]">
                {confirmation.paymentReference}
              </dd>
            </div>
          </dl>

          <p className="mt-5 text-[13px] leading-relaxed text-[#5c5969]">
            Reminders are scheduled for 24 hours and 2 hours before your visit. Keep your
            manage link below if you ever need to reschedule or cancel.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              href={`/manage/${confirmation.manageToken}`}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#3a1b2d] px-5 py-2.5 text-[13.5px] font-medium text-white transition-all duration-300 ease-out hover:bg-[#4e253d]"
            >
              Open manage booking link
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={() => {
                setConfirmation(null);
                setSelectedSlot(null);
              }}
              className="inline-flex items-center rounded-full bg-[#f5f3f7] px-4 py-2.5 text-[13.5px] font-medium text-[#5c5969] transition-all duration-300 ease-out hover:bg-[#faf0f4] hover:text-[#ad4278]"
            >
              Book another slot
            </button>
          </div>
        </div>
      </div>
    );
  }

  const summaryRows = [
    { label: "Service", value: selectedService?.name ?? "None selected", mono: false },
    { label: "Staff", value: selectedStaffName, mono: false },
    { label: "Date", value: selectedDate, mono: true },
    {
      label: "Time",
      value: selectedSlot ? selectedSlot.localTimeLabel : "Pick a slot",
      mono: true,
    },
  ];

  return (
    <div className="grid gap-5 lg:grid-cols-12 lg:items-start">
      {/* Sticky Left Summary Card */}
      <aside className="sw-card min-w-0 overflow-hidden lg:sticky lg:top-6 lg:col-span-4">
        <div className="border-b border-[#edeaf1] px-5 py-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-[#7c788b]">
              Booking Summary
            </span>
            {selectedService && (
              <span className="rounded-full bg-[#faf0f4] px-2.5 py-0.5 font-mono-num text-[11.5px] font-semibold text-[#ad4278]">
                {formatMoney(selectedService.depositCents, business.currency)} deposit
              </span>
            )}
          </div>
          <h2 className="mt-1 text-[17px] font-semibold text-[#16141f]">{business.name}</h2>
          <p className="mt-0.5 font-mono-num text-[11.5px] text-[#7c788b]">
            {business.timezone}
          </p>
        </div>

        <div className="p-5">
          <dl className="divide-y divide-[#edeaf1] text-[13.5px]">
            {summaryRows.map((row) => (
              <div
                key={row.label}
                className="flex items-baseline justify-between gap-4 py-2.5 first:pt-0"
              >
                <dt className="text-[#7c788b]">{row.label}</dt>
                <dd
                  className={`text-right font-semibold text-[#16141f] ${
                    row.mono ? "font-mono-num" : ""
                  }`}
                >
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>

          {selectedService && (
            <dl className="mt-4 space-y-2 rounded-[16px] bg-[#f5f3f7] p-4 text-[13px]">
              <div className="flex justify-between gap-2">
                <dt className="text-[#5c5969]">Service total</dt>
                <dd className="font-mono-num font-semibold text-[#16141f]">
                  {formatMoney(selectedService.priceCents, business.currency)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="font-semibold text-[#ad4278]">Deposit due now</dt>
                <dd className="font-mono-num font-bold text-[#ad4278]">
                  {formatMoney(selectedService.depositCents, business.currency)}
                </dd>
              </div>
              <div className="flex justify-between gap-2 border-t border-[#e5e1eb] pt-2 text-[12px] text-[#7c788b]">
                <dt>Remaining at shop</dt>
                <dd className="font-mono-num font-medium">
                  {formatMoney(
                    Math.max(0, selectedService.priceCents - selectedService.depositCents),
                    business.currency
                  )}
                </dd>
              </div>
            </dl>
          )}

          <p className="mt-4 text-[12px] leading-relaxed text-[#7c788b]">
            Free reschedule or deposit refund up to{" "}
            <strong className="text-[#16141f]">
              {business.cancellationWindowHours} hours
            </strong>{" "}
            before your appointment. Later cancellations forfeit the deposit.
          </p>
        </div>
      </aside>

      {/* Right Booking Steps */}
      <div className="min-w-0 space-y-4 lg:col-span-8">
        {/* Progress Stepper Card */}
        <nav
          aria-label="Booking progress"
          className="sw-card px-5 py-3.5"
        >
          <ol className="flex flex-wrap items-center gap-x-6 gap-y-2">
            {progressSteps.map((step) => (
              <li
                key={step.key}
                aria-current={step.isCurrent ? "step" : undefined}
                className={`flex items-center gap-2 text-[13px] ${
                  step.isCurrent
                    ? "font-bold text-[#3a1b2d]"
                    : step.done
                      ? "font-semibold text-[#1e293b]"
                      : "font-medium text-[#94a3b8]"
                }`}
              >
                <span
                  className={`flex h-5 w-5 items-center justify-center rounded-full font-mono-num text-[10.5px] font-bold ${
                    step.done
                      ? "bg-[#ecfdf5] text-[#16a34a]"
                      : step.isCurrent
                        ? "bg-[#3a1b2d] text-white"
                        : "bg-[#f1f5f9] text-[#64748b]"
                  }`}
                >
                  {step.done ? (
                    <Check className="h-3 w-3" strokeWidth={2.5} aria-hidden="true" />
                  ) : (
                    step.number
                  )}
                </span>
                {step.label}
              </li>
            ))}
          </ol>
        </nav>

        {/* Step 1: Pick a Service */}
        <section className="sw-card overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#edeaf1] px-5 py-4 sm:px-6">
            <h2 className="text-[15px] font-semibold text-[#16141f]">1. Pick a Service</h2>
            <span className="rounded-full bg-[#f5f3f7] px-2.5 py-0.5 font-mono-num text-[11.5px] font-medium text-[#5c5969]">
              {services.length} available
            </span>
          </div>

          <div className="divide-y divide-[#edeaf1]">
            {services.map((service) => {
              const active = service.id === selectedServiceId;
              return (
                <button
                  key={service.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedServiceId(service.id)}
                  className={`flex w-full items-start justify-between gap-4 px-5 py-4 text-left transition-all duration-300 ease-out sm:px-6 ${
                    active
                      ? "bg-[#faf0f4]"
                      : "bg-white hover:bg-[#f8fafc]"
                  }`}
                >
                  <div className="flex min-w-0 items-start gap-3.5">
                    <span
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-all duration-300 ease-out ${
                        active
                          ? "border-[#3a1b2d] bg-[#3a1b2d] text-white"
                          : "border-[#cbd5e1] bg-white"
                      }`}
                    >
                      {active && <Check className="h-3 w-3" strokeWidth={2.5} aria-hidden="true" />}
                    </span>
                    <div>
                      <p className="text-[14px] font-bold text-[#1e293b]">
                        {service.name}
                      </p>
                      {service.description && (
                        <p className="mt-0.5 max-w-[65ch] text-[13px] text-[#64748b]">
                          {service.description}
                        </p>
                      )}
                      <p className="mt-1.5 font-mono-num text-[12px] text-[#475569]">
                        {formatDuration(service.durationMinutes)} ·{" "}
                        <span className="font-semibold text-[#3a1b2d]">
                          {formatMoney(service.depositCents, business.currency)} deposit to hold
                        </span>
                      </p>
                    </div>
                  </div>
                  <span className="font-mono-num shrink-0 text-right text-[15px] font-bold text-[#1e293b]">
                    {formatMoney(service.priceCents, business.currency)}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Step 2: Choose Staff */}
        <section className="sw-card p-5 sm:p-6">
          <div className="flex items-center justify-between border-b border-[#edeaf1] pb-3.5">
            <h2 className="text-[15px] font-semibold text-[#16141f]">2. Choose Staff</h2>
            <span className="text-[12px] text-[#7c788b]">Specific person or first open</span>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              aria-pressed={selectedStaffId === "any"}
              onClick={() => setSelectedStaffId("any")}
              className={`rounded-xl border p-4 text-left transition-all duration-300 ease-out ${
                selectedStaffId === "any"
                  ? "border-[#3a1b2d] bg-[#faf0f4]"
                  : "border-[#e5e9f2] bg-white hover:border-[#cbd5e1] hover:bg-[#f8fafc]"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#f3d8e4] text-[#3a1b2d]">
                    <User className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="text-[14px] font-bold text-[#1e293b]">
                    First available
                  </span>
                </div>
                <span
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                    selectedStaffId === "any"
                      ? "border-[#3a1b2d] bg-[#3a1b2d] text-white"
                      : "border-[#cbd5e1] bg-white"
                  }`}
                >
                  {selectedStaffId === "any" && (
                    <Check className="h-3 w-3" strokeWidth={2.5} aria-hidden="true" />
                  )}
                </span>
              </div>
              <p className="mt-2 text-[12.5px] text-[#64748b]">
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
                  className={`rounded-xl border p-4 text-left transition-all duration-300 ease-out ${
                    active
                      ? "border-[#3a1b2d] bg-[#faf0f4]"
                      : "border-[#e5e9f2] bg-white hover:border-[#cbd5e1] hover:bg-[#f8fafc]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[14px] font-bold text-[#1e293b]">{member.name}</p>
                      <p className="text-[12px] text-[#64748b]">{member.roleTitle}</p>
                    </div>
                    <span
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                        active
                          ? "border-[#3a1b2d] bg-[#3a1b2d] text-white"
                          : "border-[#cbd5e1] bg-white"
                      }`}
                    >
                      {active && (
                        <Check className="h-3 w-3" strokeWidth={2.5} aria-hidden="true" />
                      )}
                    </span>
                  </div>
                  {member.bio && (
                    <p className="mt-2 text-[12px] text-[#64748b]">{member.bio}</p>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* Step 3: Pick Date & Time */}
        <section className="sw-card p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#edeaf1] pb-3.5">
            <h2 className="text-[15px] font-semibold text-[#16141f]">3. Pick Date &amp; Time</h2>
            <span className="font-mono-num text-[12px] text-[#7c788b]">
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
                    className={`flex min-w-[66px] shrink-0 flex-col items-center rounded-xl border px-2.5 py-2.5 text-center transition-all duration-300 ease-out ${
                      active
                        ? "border-[#3a1b2d] bg-[#3a1b2d] font-semibold text-white shadow-[0_6px_14px_-6px_rgba(52,84,209,0.55)]"
                        : "border-[#e5e9f2] bg-[#f8fafc] text-[#1e293b] hover:border-[#3a1b2d]/50 hover:bg-white"
                    }`}
                  >
                    <span className="text-[11.5px] font-medium opacity-80">{d.dow}</span>
                    <span className="my-0.5 font-mono-num text-[17px] font-bold leading-none">
                      {d.day}
                    </span>
                    <span className="text-[11px] opacity-80">{d.month}</span>
                  </button>
                );
              })}
            </div>

            <div className="shrink-0">
              <label
                className="mb-1 block text-[12px] font-semibold text-[#475569]"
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
                className="w-full rounded-lg border border-[#d8dfec] bg-white px-3 py-2 font-mono-num text-[12.5px] text-[#1e293b] sm:w-auto"
              />
            </div>
          </div>

          <div className="mt-5 min-h-[132px] border-t border-[#e5e9f2] pt-5">
            <span className="sr-only" role="status" aria-live="polite">
              {loadingSlots ? "Checking live openings..." : ""}
            </span>
            {loadingSlots ? (
              <SlotsSkeleton />
            ) : slotsError ? (
              <div
                role="alert"
                className="rounded-xl border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-[13px] text-[#dc2626]"
              >
                <p className="font-semibold">Openings failed to load.</p>
                <p className="mt-0.5">{slotsError} Your picks above are kept.</p>
                <button
                  type="button"
                  onClick={() => setSlotsRetry((v) => v + 1)}
                  className="mt-2 rounded-lg border border-[#dc2626] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#dc2626] transition-all duration-300 ease-out hover:bg-[#fef2f2]"
                >
                  Try loading openings again
                </button>
              </div>
            ) : groupedSlots.length === 0 ? (
              <div
                key={`${selectedDate}-${selectedStaffId}-${selectedServiceId}-empty`}
                className="slotwise-reveal rounded-xl border border-[#e5e9f2] bg-[#f8fafc] p-5 text-[13.5px] text-[#64748b]"
              >
                No open slots left on{" "}
                <span className="font-mono-num font-semibold text-[#1e293b]">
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
                    <p className="mb-2.5 text-[12px] font-bold uppercase tracking-wider text-[#64748b]">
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
                            className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border px-2 py-2 font-mono-num text-[12.5px] transition-all duration-300 ease-out disabled:cursor-not-allowed disabled:opacity-40 ${
                              isPicked
                                ? "border-[#3a1b2d] bg-[#3a1b2d] font-bold text-white shadow-[0_6px_14px_-6px_rgba(52,84,209,0.5)]"
                                : "border-[#e5e9f2] bg-[#f8fafc] font-semibold text-[#1e293b] hover:border-[#3a1b2d] hover:bg-white hover:text-[#3a1b2d]"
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

        {/* Step 4: Details & Deposit */}
        <section className="sw-card p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#edeaf1] pb-3.5">
            <h2 className="text-[15px] font-semibold text-[#16141f]">
              4. Your Details &amp; Deposit
            </h2>
            <span className="rounded-full bg-[#faf0f4] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#ad4278]">
              {stripeEnabled ? "Stripe" : "Deposit Hold"}
            </span>
          </div>

          <form onSubmit={handleConfirmBooking} noValidate className="mt-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  className="block text-[12.5px] font-semibold text-[#334155]"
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
                  className={`mt-1.5 w-full rounded-lg border bg-white px-3.5 py-2.5 text-[13.5px] text-[#1e293b] ${
                    nameError ? "border-[#dc2626]" : "border-[#d8dfec]"
                  }`}
                />
                {nameError && (
                  <p id="customerName-error" className="mt-1 text-[12px] text-[#dc2626]">
                    {nameError}
                  </p>
                )}
              </div>

              <div>
                <label
                  className="block text-[12.5px] font-semibold text-[#334155]"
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
                    if (
                      customerEmail.trim() &&
                      !EMAIL_SHAPE_REGEX.test(customerEmail.trim())
                    ) {
                      setEmailError(
                        "That email looks incomplete. Check it and try again, the manage link goes there."
                      );
                    }
                  }}
                  placeholder="jordan@fastmail.com"
                  className={`mt-1.5 w-full rounded-lg border bg-white px-3.5 py-2.5 text-[13.5px] text-[#1e293b] ${
                    emailError ? "border-[#dc2626]" : "border-[#d8dfec]"
                  }`}
                />
                {emailError && (
                  <p id="customerEmail-error" className="mt-1 text-[12px] text-[#dc2626]">
                    {emailError}
                  </p>
                )}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  className="block text-[12.5px] font-semibold text-[#334155]"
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
                  className="mt-1.5 w-full rounded-lg border border-[#d8dfec] bg-white px-3.5 py-2.5 font-mono-num text-[13.5px] text-[#1e293b]"
                />
              </div>
              <div>
                <label
                  className="block text-[12.5px] font-semibold text-[#334155]"
                  htmlFor="bookingNotes"
                >
                  Notes for the shop (optional)
                </label>
                <input
                  id="bookingNotes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Anything your specialist should know"
                  className="mt-1.5 w-full rounded-lg border border-[#d8dfec] bg-white px-3.5 py-2.5 text-[13.5px] text-[#1e293b]"
                />
              </div>
            </div>

            <div className="rounded-xl border border-[#e8d0dc] bg-[#faf0f4] p-4 text-[13px]">
              <div className="flex items-center gap-2 font-bold text-[#1e293b]">
                <CreditCard className="h-4 w-4 text-[#3a1b2d]" aria-hidden="true" />
                <span>Deposit hold policy</span>
              </div>
              <p className="mt-1 text-[12.5px] leading-relaxed text-[#475569]">
                {selectedService
                  ? `A ${formatMoney(selectedService.depositCents, business.currency)} deposit holds your time slot.`
                  : "A deposit holds your time slot."}{" "}
                Free cancellation or reschedule up to {business.cancellationWindowHours}{" "}
                hours before your visit.
              </p>
            </div>

            {submitError && (
              <p
                role="alert"
                className="rounded-xl border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-[13px] font-medium text-[#dc2626]"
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
                className="w-full rounded-full bg-[#3a1b2d] px-5 py-3 text-[14px] font-medium text-white transition-all duration-300 ease-out hover:bg-[#4e253d] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting
                  ? "Locking slot & recording deposit..."
                  : selectedService && selectedSlot
                    ? `Confirm & hold ${formatMoney(selectedService.depositCents, business.currency)} deposit`
                    : "Pick a time slot above to continue"}
              </button>
              <p
                id="booking-submit-hint"
                className="mt-2 font-mono-num text-[12px] text-[#64748b]"
              >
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
