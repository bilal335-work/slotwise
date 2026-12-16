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

const TIME_COLUMNS = ["9:00", "10:00", "11:00", "12:00", "1:00"];

interface CellSpec {
  baseStatus: "Booked" | "Open";
  primaryCheck: string;
  secondaryCheck: string;
  tone: "oxblood" | "brass" | "open";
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
        tone: "oxblood",
      },
      {
        baseStatus: "Open",
        primaryCheck: `Buffer ${bufferMinutes}m`,
        secondaryCheck: "Slot open",
        tone: "brass",
      },
      {
        baseStatus: "Booked",
        primaryCheck: "Reminder 24h",
        secondaryCheck: "Reminder 2h queued",
        tone: "oxblood",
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
        tone: "oxblood",
      },
    ],
    [
      {
        baseStatus: "Open",
        primaryCheck: `Buffer ${bufferMinutes}m`,
        secondaryCheck: "Open to book",
        tone: "brass",
      },
      {
        baseStatus: "Booked",
        primaryCheck: "Locked, no double booking",
        secondaryCheck: "Deposit held",
        tone: "oxblood",
      },
      {
        baseStatus: "Booked",
        primaryCheck: "Reminder 24h",
        secondaryCheck: "Manage link active",
        tone: "oxblood",
      },
      {
        baseStatus: "Open",
        primaryCheck: "Reminder 2h rule",
        secondaryCheck: "Open to book",
        tone: "brass",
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
        tone: "oxblood",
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
        tone: "brass",
      },
      {
        baseStatus: "Booked",
        primaryCheck: "Locked, no double booking",
        secondaryCheck: "Reminder 2h queued",
        tone: "oxblood",
      },
      {
        baseStatus: "Booked",
        primaryCheck: `${cancellationWindowHours}h cancel rule`,
        secondaryCheck: "Deposit held",
        tone: "oxblood",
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
      className="mt-12 grid gap-8 border-b border-[#e2d7cf] pb-12 lg:grid-cols-12 lg:items-start"
    >
      <div className="lg:col-span-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#5c1a24]">
          Under the calendar (Demo)
        </p>
        <h2
          id="spotlight-heading"
          className="font-display mt-2 text-2xl font-bold tracking-tight text-[#241419]"
        >
          Plain booking grid on top, shop rules underneath
        </h2>
        <p className="mt-3 max-w-[68ch] text-sm leading-relaxed text-[#6f5f63]">
          Customers see a straightforward list of open and booked times. Underneath each
          cell, Slotwise checks staff breaks and buffers, holds deposits, schedules
          reminders, and locks minutes in the database so two people cannot book the same
          slot.
        </p>
        <p className="mt-3 max-w-[68ch] text-sm leading-relaxed text-[#6f5f63]">
          Move your cursor across the demo schedule to inspect what is checked, or use the
          button to show every annotation at once.
        </p>
      </div>

      <div className="slotwise-spotlight-shell min-w-0 lg:col-span-8">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono-num text-[11px] uppercase tracking-[0.12em] text-[#6f5f63]">
            Fictional demo schedule ledger
          </span>
          <button
            type="button"
            aria-pressed={revealed}
            onClick={() => setRevealed((v) => !v)}
            className={`slotwise-spotlight-toggle rounded-sm border px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5c1a24] ${
              revealed
                ? "border-[#5c1a24] bg-[#5c1a24] text-[#fbf9f6]"
                : "border-[#241419] bg-[#ffffff] text-[#241419] hover:bg-[#f4efe8]"
            }`}
          >
            {revealed ? "Hide the checks" : "Reveal what Slotwise checks"}
          </button>
        </div>

        <div
          tabIndex={0}
          aria-label="Demo staff schedule ledger. Focus or move cursor to inspect Slotwise deposit, reminder, buffer, and lock checks."
          data-revealed={revealed ? "true" : "false"}
          data-pointer={pointerActive ? "active" : "idle"}
          onPointerLeave={handlePointerLeave}
          className="slotwise-spotlight-panel rounded-sm border border-[#e2d7cf] bg-[#ffffff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5c1a24]"
        >
          <div className="overflow-x-auto">
            <div
              onPointerMove={handlePointerMove}
              className="relative min-w-[600px]"
            >
              {/* Base flat ledger grid */}
              <div className="grid grid-cols-[132px_repeat(5,minmax(92px,1fr))] divide-x divide-[#e2d7cf] border-b border-[#e2d7cf] bg-[#fbf9f6]">
                <div className="px-3 py-2.5 font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[#6f5f63]">
                  Staff (Demo)
                </div>
                {TIME_COLUMNS.map((time) => (
                  <div
                    key={time}
                    className="px-2.5 py-2.5 font-mono-num text-xs font-semibold text-[#241419]"
                  >
                    {time}
                  </div>
                ))}
              </div>

              <div className="divide-y divide-[#e2d7cf]">
                {rows.map((row) => (
                  <div
                    key={row.staffName}
                    className="grid h-[70px] grid-cols-[132px_repeat(5,minmax(92px,1fr))] divide-x divide-[#e2d7cf]"
                  >
                    <div className="flex items-center px-3 py-2 text-xs font-medium text-[#241419]">
                      <span className="truncate">{row.staffName}</span>
                    </div>
                    {row.cells.map((cell, idx) => (
                      <div
                        key={`${row.staffName}-${idx}`}
                        className={`flex flex-col justify-center px-2.5 py-2 ${
                          cell.baseStatus === "Booked"
                            ? "bg-[#f4efe8]/70 text-[#6f5f63]"
                            : "bg-[#ffffff] text-[#6f5f63]"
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
                className="slotwise-spotlight-overlay pointer-events-none absolute inset-0 bg-[#fbf9f6]"
              >
                <div className="grid grid-cols-[132px_repeat(5,minmax(92px,1fr))] divide-x divide-[#e2d7cf] border-b border-[#5c1a24]/30 bg-[#f4efe8]">
                  <div className="px-3 py-2.5 font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[#5c1a24]">
                    Slotwise checks
                  </div>
                  {TIME_COLUMNS.map((time) => (
                    <div
                      key={time}
                      className="px-2.5 py-2.5 font-mono-num text-xs font-semibold text-[#5c1a24]"
                    >
                      {time}
                    </div>
                  ))}
                </div>

                <div className="divide-y divide-[#e2d7cf]">
                  {rows.map((row) => (
                    <div
                      key={`${row.staffName}-overlay`}
                      className="grid h-[70px] grid-cols-[132px_repeat(5,minmax(92px,1fr))] divide-x divide-[#e2d7cf]"
                    >
                      <div className="flex items-center bg-[#ffffff] px-3 py-2 text-xs font-semibold text-[#241419]">
                        <span className="truncate">{row.staffName}</span>
                      </div>
                      {row.cells.map((cell, idx) => {
                        const toneClasses =
                          cell.tone === "oxblood"
                            ? "bg-[#5c1a24]/10 border-l-2 border-l-[#5c1a24]"
                            : cell.tone === "brass"
                              ? "bg-[#b08a3c]/12 border-l-2 border-l-[#b08a3c]"
                              : "bg-[#ffffff]";
                        return (
                          <div
                            key={`${row.staffName}-overlay-${idx}`}
                            className={`flex flex-col justify-center px-2.5 py-1.5 ${toneClasses}`}
                          >
                            <span
                              className={`font-mono-num text-[11px] font-semibold leading-tight ${
                                cell.tone === "oxblood"
                                  ? "text-[#5c1a24]"
                                  : cell.tone === "brass"
                                    ? "text-[#7a5b1b]"
                                    : "text-[#241419]"
                              }`}
                            >
                              {cell.primaryCheck}
                            </span>
                            <span className="mt-0.5 text-[10px] leading-tight text-[#6f5f63]">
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

        <ul className="mt-3 space-y-1 border-t border-[#e2d7cf] pt-3 text-xs text-[#6f5f63]">
          <li>
            <span className="font-mono-num font-medium text-[#241419]">
              Deposit &amp; cutoff:
            </span>{" "}
            Demo deposit held at booking, refundable up to {cancellationWindowHours} hours
            before the appointment.
          </li>
          <li>
            <span className="font-mono-num font-medium text-[#241419]">
              Reminders:
            </span>{" "}
            24h and 2h email reminder records scheduled automatically per confirmed visit.
          </li>
          <li>
            <span className="font-mono-num font-medium text-[#241419]">
              Slot lock &amp; buffer:
            </span>{" "}
            Minute-level locks prevent double booking and keep a {bufferMinutes}-minute
            buffer between visits.
          </li>
          <li>
            <span className="font-mono-num font-medium text-[#241419]">
              Workload shading (Demo):
            </span>{" "}
            Oxblood cells show locked bookings with deposits; brass cells mark buffer and
            reminder checks.
          </li>
        </ul>
      </div>
    </section>
  );
}
