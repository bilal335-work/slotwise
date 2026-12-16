"use client";

import { useState } from "react";

interface BookingSpotlightProps {
  staffNames: string[];
  bufferMinutes: number;
  cancellationWindowHours: number;
}

const DEFAULT_DEMO_STAFF = [
  "Martin Bramwell",
  "Hannah Kowalski",
  "Devon Patel",
];

const TIME_COLUMNS = ["09:00", "10:00", "11:00", "12:00", "13:00"];

interface CellSpec {
  baseStatus: "Booked" | "Open";
  primaryCheck: string;
  secondaryCheck: string;
  tone: "booked" | "check" | "open";
}

function buildDemoRows(
  staffNames: string[],
  bufferMinutes: number,
  cancellationWindowHours: number
): Array<{ staffName: string; cells: CellSpec[] }> {
  const names = (staffNames.length > 0 ? staffNames : DEFAULT_DEMO_STAFF).slice(0, 3);

  const rowTemplates: CellSpec[][] = [
    [
      {
        baseStatus: "Booked",
        primaryCheck: "Deposit held",
        secondaryCheck: "Locked, no double booking",
        tone: "booked",
      },
      {
        baseStatus: "Open",
        primaryCheck: `Buffer ${bufferMinutes}m`,
        secondaryCheck: "Slot open",
        tone: "check",
      },
      {
        baseStatus: "Booked",
        primaryCheck: "Reminder 24h",
        secondaryCheck: "Reminder 2h queued",
        tone: "booked",
      },
      {
        baseStatus: "Open",
        primaryCheck: "Break check ok",
        secondaryCheck: "Open to book",
        tone: "open",
      },
      {
        baseStatus: "Booked",
        primaryCheck: `${cancellationWindowHours}h refund cutoff`,
        secondaryCheck: "Deposit held",
        tone: "booked",
      },
    ],
    [
      {
        baseStatus: "Open",
        primaryCheck: `Buffer ${bufferMinutes}m`,
        secondaryCheck: "Open to book",
        tone: "check",
      },
      {
        baseStatus: "Booked",
        primaryCheck: "Locked, no double booking",
        secondaryCheck: "Deposit held",
        tone: "booked",
      },
      {
        baseStatus: "Booked",
        primaryCheck: "Reminder 24h",
        secondaryCheck: "Manage link active",
        tone: "booked",
      },
      {
        baseStatus: "Open",
        primaryCheck: "Reminder 2h rule",
        secondaryCheck: "Open to book",
        tone: "check",
      },
      {
        baseStatus: "Open",
        primaryCheck: "DST timezone ok",
        secondaryCheck: "Open to book",
        tone: "open",
      },
    ],
    [
      {
        baseStatus: "Booked",
        primaryCheck: "Reminder 24h",
        secondaryCheck: "Deposit held",
        tone: "booked",
      },
      {
        baseStatus: "Open",
        primaryCheck: "Min notice checked",
        secondaryCheck: "Open to book",
        tone: "open",
      },
      {
        baseStatus: "Open",
        primaryCheck: `Buffer ${bufferMinutes}m`,
        secondaryCheck: "Open to book",
        tone: "check",
      },
      {
        baseStatus: "Booked",
        primaryCheck: "Locked, no double booking",
        secondaryCheck: "Reminder 2h queued",
        tone: "booked",
      },
      {
        baseStatus: "Booked",
        primaryCheck: `${cancellationWindowHours}h cancel rule`,
        secondaryCheck: "Deposit held",
        tone: "booked",
      },
    ],
  ];

  return names.map((staffName, idx) => ({
    staffName,
    cells: rowTemplates[idx % rowTemplates.length],
  }));
}

export function BookingSpotlight({
  staffNames,
  bufferMinutes,
  cancellationWindowHours,
}: BookingSpotlightProps) {
  const [revealed, setRevealed] = useState(false);
  const [pointerActive, setPointerActive] = useState(false);

  const rows = buildDemoRows(staffNames, bufferMinutes, cancellationWindowHours);

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType === "touch") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    e.currentTarget.style.setProperty("--spotlight-x", `${x}px`);
    e.currentTarget.style.setProperty("--spotlight-y", `${y}px`);
    if (!pointerActive) {
      setPointerActive(true);
    }
  }

  function handlePointerLeave() {
    if (pointerActive) {
      setPointerActive(false);
    }
  }

  return (
    <section
      aria-labelledby="spotlight-heading"
      className="mt-16 grid gap-8 border-b border-line pb-16 lg:grid-cols-12 lg:items-start"
    >
      <div className="lg:col-span-4">
        <div className="flex items-center gap-2">
          <span className="h-[1px] w-6 bg-accent" aria-hidden="true" />
          <p className="font-mono-num text-[11px] font-medium uppercase tracking-[0.14em] text-ink-2">
            Under the calendar (Demo)
          </p>
        </div>
        <h2
          id="spotlight-heading"
          className="font-display mt-3 text-2xl leading-[1.15] text-ink sm:text-3xl"
        >
          Quiet ledger on top, shop rules underneath
        </h2>
        <p className="mt-4 max-w-[65ch] text-sm leading-relaxed text-ink-2">
          Customers see a straightforward list of open and booked times. Underneath each
          cell, Slotwise checks staff breaks and buffers, holds deposits, schedules
          reminders, and locks minutes in the database so two people cannot book the same
          slot.
        </p>
        <p className="mt-3 max-w-[65ch] text-sm leading-relaxed text-ink-2">
          Move your cursor across the demo diary to inspect what is checked, or use the
          toggle to show every annotation at once.
        </p>
      </div>

      <div className="slotwise-spotlight-shell min-w-0 lg:col-span-8">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono-num text-[11px] uppercase tracking-[0.12em] text-ink-2">
            Fictional demo schedule ledger
          </span>
          <button
            type="button"
            aria-pressed={revealed}
            onClick={() => setRevealed((v) => !v)}
            className={`slotwise-spotlight-toggle inline-flex items-center gap-2 rounded-[3px] border px-3 py-1.5 text-xs font-semibold transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
              revealed
                ? "border-teal bg-teal text-on-teal"
                : "border-ink bg-surface text-ink hover:bg-surface-2"
            }`}
          >
            <span
              aria-hidden="true"
              className={`h-1.5 w-1.5 rounded-full ${
                revealed ? "bg-accent" : "bg-ink-2"
              }`}
            />
            {revealed ? "Hide the checks" : "Reveal what Slotwise checks"}
          </button>
        </div>

        <div
          tabIndex={0}
          aria-label="Demo staff schedule ledger. Focus or move cursor to inspect Slotwise deposit, reminder, buffer, and lock checks."
          data-revealed={revealed ? "true" : "false"}
          data-pointer={pointerActive ? "active" : "idle"}
          onPointerLeave={handlePointerLeave}
          className="slotwise-spotlight-panel overflow-hidden rounded-[6px] border border-line bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <div className="overflow-x-auto">
            <div
              onPointerMove={handlePointerMove}
              className="relative min-w-[600px]"
            >
              {/* Base flat ledger grid */}
              <div className="grid grid-cols-[140px_repeat(5,minmax(92px,1fr))] divide-x divide-line border-b border-line bg-paper">
                <div className="px-3 py-2.5 font-mono-num text-[11px] font-medium uppercase tracking-wider text-ink-2">
                  Staff (Demo)
                </div>
                {TIME_COLUMNS.map((time) => (
                  <div
                    key={time}
                    className="relative px-2.5 py-2.5 font-mono-num text-xs font-medium text-ink"
                  >
                    <span
                      className="absolute left-0 top-0 h-1.5 w-[1px] bg-ink-2/50"
                      aria-hidden="true"
                    />
                    {time}
                  </div>
                ))}
              </div>

              <div className="divide-y divide-line">
                {rows.map((row) => (
                  <div
                    key={row.staffName}
                    className="grid h-[72px] grid-cols-[140px_repeat(5,minmax(92px,1fr))] divide-x divide-line"
                  >
                    <div className="flex items-center px-3 py-2 text-xs font-medium text-ink">
                      <span className="truncate">{row.staffName}</span>
                    </div>
                    {row.cells.map((cell, idx) => (
                      <div
                        key={`${row.staffName}-${idx}`}
                        className={`flex flex-col justify-center px-2.5 py-2 ${
                          cell.baseStatus === "Booked"
                            ? "bg-surface-2/70 text-ink-2"
                            : "bg-surface text-ink-2"
                        }`}
                      >
                        <span className="font-mono-num text-[11px] font-medium">
                          {cell.baseStatus}
                        </span>
                      </div>
                    ))}
                  </div>
                ))}
              </div>

              {/* Spotlight overlay with identical geometry */}
              <div
                aria-hidden="true"
                className="slotwise-spotlight-overlay pointer-events-none absolute inset-0 bg-paper"
              >
                <div className="grid grid-cols-[140px_repeat(5,minmax(92px,1fr))] divide-x divide-teal-mid border-b border-teal-mid bg-teal text-on-teal">
                  <div className="px-3 py-2.5 font-mono-num text-[11px] font-medium uppercase tracking-wider text-on-teal">
                    Slotwise checks
                  </div>
                  {TIME_COLUMNS.map((time) => (
                    <div
                      key={time}
                      className="px-2.5 py-2.5 font-mono-num text-xs font-medium text-on-teal"
                    >
                      {time}
                    </div>
                  ))}
                </div>

                <div className="divide-y divide-line">
                  {rows.map((row) => (
                    <div
                      key={`${row.staffName}-overlay`}
                      className="grid h-[72px] grid-cols-[140px_repeat(5,minmax(92px,1fr))] divide-x divide-line"
                    >
                      <div className="flex items-center bg-surface px-3 py-2 text-xs font-semibold text-ink">
                        <span className="truncate">{row.staffName}</span>
                      </div>
                      {row.cells.map((cell, idx) => {
                        const toneClasses =
                          cell.tone === "booked"
                            ? "bg-teal/8"
                            : cell.tone === "check"
                              ? "bg-surface-2"
                              : "bg-surface";
                        return (
                          <div
                            key={`${row.staffName}-overlay-${idx}`}
                            className={`flex flex-col justify-center px-2.5 py-1.5 ${toneClasses}`}
                          >
                            <span
                              className={`font-mono-num text-[11px] font-semibold leading-tight ${
                                cell.tone === "booked"
                                  ? "text-ink"
                                  : cell.tone === "check"
                                    ? "text-warning"
                                    : "text-ink"
                              }`}
                            >
                              {cell.primaryCheck}
                            </span>
                            <span className="mt-0.5 text-[10px] leading-tight text-ink-2">
                              {cell.secondaryCheck}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        <ul className="mt-4 space-y-1.5 border-t border-line pt-4 text-xs text-ink-2">
          <li>
            <span className="font-mono-num font-medium text-ink">
              Deposit &amp; cutoff:
            </span>{" "}
            Demo deposit held at booking, refundable up to {cancellationWindowHours} hours
            before the appointment.
          </li>
          <li>
            <span className="font-mono-num font-medium text-ink">
              Reminders:
            </span>{" "}
            24h and 2h email reminder records scheduled automatically per confirmed visit.
          </li>
          <li>
            <span className="font-mono-num font-medium text-ink">
              Slot lock &amp; buffer:
            </span>{" "}
            Minute-level locks prevent double booking and keep a {bufferMinutes}-minute
            buffer between visits.
          </li>
          <li>
            <span className="font-mono-num font-medium text-ink">
              Diary shading (Demo):
            </span>{" "}
            Teal tinted cells mark locked bookings with deposits; muted
            cells mark buffer and reminder checks.
          </li>
        </ul>
      </div>
    </section>
  );
}
