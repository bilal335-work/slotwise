"use client";

import * as React from "react";
import {
  Bell,
  Clock,
  Globe,
  Scissors,
  Sparkles,
  Stethoscope,
  Wallet,
  Wrench,
} from "lucide-react";

interface SlotTokenItem {
  id: string;
  label: string;
  title: string;
  detail: string;
  bg: string;
  dot: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}

const SLOT_TOKENS: SlotTokenItem[] = [
  {
    id: "barbers",
    label: "Barbers",
    title: "Barbershops & Grooming",
    detail:
      "Per-chair weekly hours, recurring lunch breaks, and service buffers—like the seeded Bramwell Barber Shop demo.",
    bg: "linear-gradient(155deg, #9d50ff 0%, #6d28d9 100%)",
    dot: "#7c3aed",
    icon: Scissors,
  },
  {
    id: "clinics",
    label: "Clinics",
    title: "Clinics & Consultations",
    detail:
      "Fixed appointment durations, private manage links for rescheduling, and intake notes saved directly on each booking.",
    bg: "linear-gradient(155deg, #0ea5e9 0%, #0284c7 100%)",
    dot: "#0284c7",
    icon: Stethoscope,
  },
  {
    id: "studios",
    label: "Studios",
    title: "Studios & Specialists",
    detail:
      "Customers pick a specific specialist or 'First available' to inspect combined openings across the whole team.",
    bg: "linear-gradient(155deg, #22c55e 0%, #15803d 100%)",
    dot: "#16a34a",
    icon: Sparkles,
  },
  {
    id: "deposits",
    label: "Deposits",
    title: "Policy-Backed Deposit Holds",
    detail:
      "Hold deposits at booking time in Demo Payment Mode or Stripe test mode. Early cancellations refund automatically; late ones forfeit.",
    bg: "linear-gradient(155deg, #fb923c 0%, #ea580c 100%)",
    dot: "#ea580c",
    icon: Wallet,
  },
  {
    id: "repairs",
    label: "Repairs",
    title: "Repair & Bench Shops",
    detail:
      "Configurable slot intervals (5 to 60 min), minimum notice windows, and max advance booking limits per shop.",
    bg: "linear-gradient(155deg, #3b82f6 0%, #1d4ed8 100%)",
    dot: "#2563eb",
    icon: Wrench,
  },
  {
    id: "timezones",
    label: "Timezones",
    title: "DST-Safe IANA Timezones",
    detail:
      "Luxon walks candidate slots in elapsed UTC milliseconds so spring-forward gaps and fall-back repeated hours never corrupt durations.",
    bg: "linear-gradient(155deg, #14b8a6 0%, #0f766e 100%)",
    dot: "#0d9488",
    icon: Globe,
  },
  {
    id: "reminders",
    label: "Reminders",
    title: "Tracked Reminder Queue",
    detail:
      "Confirmation, 24-hour, and 2-hour reminders are persisted in SQLite and dispatched via the dashboard button or CLI worker.",
    bg: "linear-gradient(155deg, #f43f5e 0%, #be123c 100%)",
    dot: "#e11d48",
    icon: Bell,
  },
];

export function ChromeSlotDock() {
  // Center token ("Deposits") starts elevated out of its glowing slot, matching the reference composition
  const [activeIdx, setActiveIdx] = React.useState(3);
  const current = SLOT_TOKENS[activeIdx];

  return (
    <section id="shops" className="lml-sec sw-dock-sec" data-sec="shops" aria-labelledby="sw-dock-heading">
      <div className="lml-wrap" data-rv>
        <div className="sw-dock-shell">
          <div className="sw-dock-head">
            <div>
              <p className="lml-kicker">Every shop type, one slot engine</p>
              <h2 id="sw-dock-heading" className="sw-dock-title">
                Pick a slot to inspect how Slotwise handles it
              </h2>
            </div>

            <div className="sw-dock-readout" aria-live="polite">
              <span className="sw-dock-readout-tag">
                <span className="sw-dock-dot" style={{ background: current.dot }} aria-hidden="true" />
                {current.title}
              </span>
              <p>{current.detail}</p>
            </div>
          </div>

          <div className="sw-dock-stage" role="tablist" aria-label="Slotwise shop modules">
            {SLOT_TOKENS.map((item, idx) => {
              const Icon = item.icon;
              const isActive = idx === activeIdx;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  data-active={isActive ? "true" : "false"}
                  className="sw-slot-col"
                  onClick={() => setActiveIdx(idx)}
                  onMouseEnter={() => setActiveIdx(idx)}
                >
                  <div className="sw-token-wrap">
                    <div className="sw-token-rim">
                      <div className="sw-token-face" style={{ background: item.bg }}>
                        <Icon className="h-6 w-6 sm:h-8 sm:w-8" strokeWidth={2} />
                      </div>
                    </div>
                  </div>
                  <div className="sw-pedestal">
                    <span className="sw-slot-glow" aria-hidden="true" />
                    <span className="sw-slot-label">{item.label}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

const RADIAL_TICKS = Array.from({ length: 72 }, (_, i) => {
  const angle = (i / 72) * Math.PI * 2 - Math.PI / 2;
  const isMajor = i % 6 === 0;
  const r1 = isMajor ? 82 : 87;
  const r2 = 96;
  return {
    x1: (100 + Math.cos(angle) * r1).toFixed(1),
    y1: (100 + Math.sin(angle) * r1).toFixed(1),
    x2: (100 + Math.cos(angle) * r2).toFixed(1),
    y2: (100 + Math.sin(angle) * r2).toFixed(1),
    opacity: isMajor ? 0.92 : 0.45,
  };
});

export function EnginePrismCarousel({
  cancellationWindowHours,
  bufferMinutes,
}: {
  cancellationWindowHours: number;
  bufferMinutes: number;
}) {
  const [slide, setSlide] = React.useState<0 | 1 | 2>(0);
  const [depositPct, setDepositPct] = React.useState(25);

  const sampleServicePrice = 60;
  const heldDollars = Math.round((sampleServicePrice * depositPct) / 100);

  const prevIdx = ((slide + 2) % 3) as 0 | 1 | 2;
  const nextIdx = ((slide + 1) % 3) as 0 | 1 | 2;

  const auraColors: Record<0 | 1 | 2, string> = {
    0: "linear-gradient(90deg, #06b6d4, #2563eb, #38bdf8)",
    1: "linear-gradient(90deg, #f97316, #84cc16, #f43f5e)",
    2: "linear-gradient(90deg, #a855f7, #ec4899, #6366f1)",
  };

  const renderFlankPreview = (idx: 0 | 1 | 2, side: "left" | "right") => {
    const cls =
      idx === 0
        ? "sw-prism-card--blue"
        : idx === 1
          ? "sw-prism-card--amber"
          : "sw-prism-card--violet";
    const label =
      idx === 0
        ? "Deposit hold per service"
        : idx === 1
          ? "Slot lock precision"
          : "Refund cutoff window";
    const metric =
      idx === 0 ? `${depositPct}%` : idx === 1 ? "60s" : `${cancellationWindowHours}h`;
    const sub =
      idx === 0
        ? "Tuned per service"
        : idx === 1
          ? `${bufferMinutes}m turnover buffer`
          : "Private manage link";

    return (
      <button
        type="button"
        onClick={() => setSlide(idx)}
        aria-label={`Inspect ${label}`}
        className={`sw-prism-flank sw-prism-flank--${side} ${cls}`}
      >
        <span className="sw-prism-head">{label}</span>
        <span className="sw-prism-big" style={{ fontSize: "48px" }}>
          {metric}
        </span>
        <span className="sw-prism-foot">
          <span>{sub}</span>
        </span>
      </button>
    );
  };

  return (
    <section id="engine" className="lml-sec sw-prism-sec" data-sec="engine" aria-labelledby="sw-prism-heading">
      <div className="lml-wrap" data-rv>
        <div className="sw-prism-shell">
          <div className="sw-prism-top">
            <div>
              <p className="lml-kicker">Scheduling mechanics</p>
              <h2 id="sw-prism-heading" className="sw-dock-title">
                Rules enforced in the database, not just the UI
              </h2>
            </div>

            <div className="sw-prism-pills" role="group" aria-label="Select rule card">
              <button
                type="button"
                aria-pressed={slide === 0}
                onClick={() => setSlide(0)}
              >
                Deposit hold
              </button>
              <button
                type="button"
                aria-pressed={slide === 1}
                onClick={() => setSlide(1)}
              >
                Slot lock
              </button>
              <button
                type="button"
                aria-pressed={slide === 2}
                onClick={() => setSlide(2)}
              >
                Refund window
              </button>
            </div>
          </div>

          <div className="sw-prism-stage">
            <div
              className="sw-prism-aura sw-prism-aura--top"
              style={{ background: auraColors[slide] }}
              aria-hidden="true"
            />
            <div
              className="sw-prism-aura sw-prism-aura--bot"
              style={{ background: auraColors[slide] }}
              aria-hidden="true"
            />

            {renderFlankPreview(prevIdx, "left")}

            {slide === 0 ? (
              <div key="slide-0" className="sw-prism-center sw-prism-card--blue console-dissolve">
                <div className="sw-prism-head">
                  Deposit hold
                  <br />
                  per service
                </div>

                <div className="sw-prism-metric-wrap">
                  <div className="sw-prism-big">
                    <span>{depositPct}</span>
                    <span className="sw-prism-unit">%</span>
                  </div>
                  <div className="sw-prism-slider-wrap">
                    <label htmlFor="sw-prism-deposit-range" className="lml-sr">
                      Deposit percentage
                    </label>
                    <input
                      id="sw-prism-deposit-range"
                      type="range"
                      min={10}
                      max={50}
                      step={5}
                      value={depositPct}
                      onChange={(e) => setDepositPct(Number(e.target.value))}
                      className="sw-prism-range"
                    />
                    <div className="sw-prism-ends">
                      <span>Flexible</span>
                      <span>Strict</span>
                    </div>
                  </div>
                </div>

                <div className="sw-prism-foot">
                  <span>Tuned per service</span>
                  <small>
                    ${heldDollars} hold on ${sampleServicePrice} visit
                  </small>
                </div>
              </div>
            ) : slide === 1 ? (
              <div key="slide-1" className="sw-prism-center sw-prism-card--amber console-dissolve">
                <div className="sw-prism-head">
                  Minute-level
                  <br />
                  slot lock
                </div>

                <div className="sw-prism-metric-wrap">
                  <div className="sw-prism-dial">
                    <svg viewBox="0 0 200 200" aria-hidden="true">
                      {RADIAL_TICKS.map((t, idx) => (
                        <line
                          key={idx}
                          x1={t.x1}
                          y1={t.y1}
                          x2={t.x2}
                          y2={t.y2}
                          stroke="#fffde8"
                          strokeWidth="1.4"
                          strokeLinecap="round"
                          strokeOpacity={t.opacity}
                        />
                      ))}
                    </svg>
                    <div className="sw-prism-big" style={{ color: "#f6f7d7" }}>
                      <span>60</span>
                      <span className="sw-prism-unit">sec</span>
                    </div>
                  </div>
                </div>

                <div className="sw-prism-foot">
                  <span>StaffTimeBlock unique index</span>
                  <small>+{bufferMinutes}m chair buffer</small>
                </div>
              </div>
            ) : (
              <div key="slide-2" className="sw-prism-center sw-prism-card--violet console-dissolve">
                <div className="sw-prism-head">
                  Free cancel &amp;
                  <br />
                  reschedule cutoff
                </div>

                <div className="sw-prism-metric-wrap">
                  <div className="sw-prism-pilltrack">
                    <div className="sw-prism-big" style={{ fontSize: "52px" }}>
                      <span>{cancellationWindowHours}</span>
                      <span className="sw-prism-unit">hr</span>
                    </div>
                  </div>
                </div>

                <div className="sw-prism-foot">
                  <span>Applied on every manage link</span>
                  <small>
                    <Clock className="inline h-3.5 w-3.5" aria-hidden="true" />{" "}
                    Auto refund/forfeit
                  </small>
                </div>
              </div>
            )}

            {renderFlankPreview(nextIdx, "right")}
          </div>
        </div>
      </div>
    </section>
  );
}
