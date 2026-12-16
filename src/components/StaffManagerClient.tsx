"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { SHORT_DAY_NAMES } from "@/lib/format";

interface StaffItem {
  id: string;
  name: string;
  roleTitle: string;
  bio: string;
  isActive: boolean;
  workingHours: Array<{
    dayOfWeek: number;
    isWorking: boolean;
    startTime: string;
    endTime: string;
  }>;
  breaks: Array<{
    dayOfWeek: number | null;
    label: string;
    startTime: string;
    endTime: string;
  }>;
  daysOff: Array<{
    date: string;
    reason: string;
  }>;
}

function StaffEditorCard({ staff }: { staff: StaffItem }) {
  const router = useRouter();
  const [hours, setHours] = useState(
    [0, 1, 2, 3, 4, 5, 6].map((dow) => {
      const found = staff.workingHours.find((w) => w.dayOfWeek === dow);
      return (
        found ?? {
          dayOfWeek: dow,
          isWorking: false,
          startTime: "09:00",
          endTime: "17:00",
        }
      );
    })
  );
  const [breaks, setBreaks] = useState(staff.breaks);
  const [daysOff, setDaysOff] = useState(staff.daysOff);
  const [newOffDate, setNewOffDate] = useState("");
  const [newOffReason, setNewOffReason] = useState("Day off");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function saveSchedule() {
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      const res = await fetch(`/api/dashboard/staff/${staff.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workingHours: hours,
          breaks,
          daysOff,
        }),
      });
      if (res.ok) {
        setMessage("Schedule saved.");
        router.refresh();
      } else {
        const data = await res.json();
        setError(data.error ?? "Failed to save.");
      }
    } catch {
      setError("Network error saving schedule.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="rounded-sm border border-[#e2d7cf] bg-[#ffffff] p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e2d7cf] pb-4">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight text-[#241419]">
            {staff.name}
          </h2>
          <p className="text-xs text-[#6f5f63]">{staff.roleTitle}</p>
        </div>
        <button
          type="button"
          onClick={saveSchedule}
          disabled={saving}
          className="rounded-sm bg-[#241419] px-4 py-2 text-xs font-semibold text-[#fbf9f6] transition hover:bg-[#5c1a24] disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save schedule"}
        </button>
      </div>

      {message && (
        <p
          role="status"
          className="mt-3 rounded-[2px] border border-[#b08a3c]/50 bg-[#f4efe8] px-3 py-1.5 text-xs font-medium text-[#241419]"
        >
          {message}
        </p>
      )}
      {error && (
        <p
          role="alert"
          className="mt-3 rounded-[2px] border border-[#5c1a24]/30 bg-[#5c1a24]/10 px-3 py-1.5 text-xs font-medium text-[#5c1a24]"
        >
          {error}
        </p>
      )}

      <div className="mt-5 grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#6f5f63]">
            Weekly hours
          </p>
          <div className="space-y-2">
            {hours.map((h, idx) => {
              const dayName = SHORT_DAY_NAMES[h.dayOfWeek];
              const checkboxId = `staff-${staff.id}-day-${h.dayOfWeek}-working`;
              return (
                <div
                  key={h.dayOfWeek}
                  className="flex flex-wrap items-center gap-3 text-xs"
                >
                  <label
                    htmlFor={checkboxId}
                    className="flex w-20 items-center gap-2 font-medium text-[#241419]"
                  >
                    <input
                      id={checkboxId}
                      type="checkbox"
                      checked={h.isWorking}
                      onChange={(e) => {
                        const next = [...hours];
                        next[idx] = { ...h, isWorking: e.target.checked };
                        setHours(next);
                      }}
                    />
                    {dayName}
                  </label>

                  {h.isWorking ? (
                    <div className="flex items-center gap-2 font-mono-num">
                      <input
                        type="time"
                        aria-label={`${dayName} start time for ${staff.name}`}
                        value={h.startTime}
                        onChange={(e) => {
                          const next = [...hours];
                          next[idx] = { ...h, startTime: e.target.value };
                          setHours(next);
                        }}
                        className="rounded-[2px] border border-[#e2d7cf] bg-[#ffffff] px-2 py-1 text-[#241419]"
                      />
                      <span className="text-[#6f5f63]">to</span>
                      <input
                        type="time"
                        aria-label={`${dayName} end time for ${staff.name}`}
                        value={h.endTime}
                        onChange={(e) => {
                          const next = [...hours];
                          next[idx] = { ...h, endTime: e.target.value };
                          setHours(next);
                        }}
                        className="rounded-[2px] border border-[#e2d7cf] bg-[#ffffff] px-2 py-1 text-[#241419]"
                      />
                    </div>
                  ) : (
                    <span className="text-[#6f5f63]">Off</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="space-y-5 lg:col-span-5">
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#6f5f63]">
              Daily breaks
            </p>
            {breaks.length === 0 ? (
              <p className="text-xs text-[#6f5f63]">No breaks set.</p>
            ) : (
              <div className="space-y-2">
                {breaks.map((brk, idx) => (
                  <div
                    key={`${brk.label}-${idx}`}
                    className="flex flex-wrap items-center gap-2 text-xs"
                  >
                    <input
                      aria-label={`Break ${idx + 1} label for ${staff.name}`}
                      value={brk.label}
                      onChange={(e) => {
                        const next = [...breaks];
                        next[idx] = { ...brk, label: e.target.value };
                        setBreaks(next);
                      }}
                      className="w-28 rounded-[2px] border border-[#e2d7cf] bg-[#ffffff] px-2 py-1 text-[#241419]"
                    />
                    <input
                      type="time"
                      aria-label={`Daily break ${idx + 1} start time for ${staff.name}`}
                      value={brk.startTime}
                      onChange={(e) => {
                        const next = [...breaks];
                        next[idx] = { ...brk, startTime: e.target.value };
                        setBreaks(next);
                      }}
                      className="rounded-[2px] border border-[#e2d7cf] bg-[#ffffff] px-2 py-1 font-mono-num text-[#241419]"
                    />
                    <input
                      type="time"
                      aria-label={`Daily break ${idx + 1} end time for ${staff.name}`}
                      value={brk.endTime}
                      onChange={(e) => {
                        const next = [...breaks];
                        next[idx] = { ...brk, endTime: e.target.value };
                        setBreaks(next);
                      }}
                      className="rounded-[2px] border border-[#e2d7cf] bg-[#ffffff] px-2 py-1 font-mono-num text-[#241419]"
                    />
                    <button
                      type="button"
                      onClick={() => setBreaks(breaks.filter((_, i) => i !== idx))}
                      className="text-[#5c1a24] hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
            <button
              type="button"
              onClick={() =>
                setBreaks([
                  ...breaks,
                  {
                    dayOfWeek: null,
                    label: "Break",
                    startTime: "12:30",
                    endTime: "13:00",
                  },
                ])
              }
              className="mt-2 text-xs font-medium text-[#5c1a24] underline"
            >
              + Add break
            </button>
          </div>

          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#6f5f63]">
              Days off
            </p>
            <div className="space-y-1.5 text-xs">
              {daysOff.map((d) => (
                <div
                  key={d.date}
                  className="flex items-center justify-between rounded-[2px] border border-[#e2d7cf] bg-[#fbf9f6] px-2.5 py-1.5"
                >
                  <span className="text-[#241419]">
                    <span className="font-mono-num font-medium">{d.date}</span> · {d.reason}
                  </span>
                  <button
                    type="button"
                    onClick={() => setDaysOff(daysOff.filter((item) => item.date !== d.date))}
                    className="text-[#5c1a24] hover:underline"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
            <div className="mt-2 flex flex-wrap gap-2 text-xs">
              <input
                type="date"
                aria-label={`Day off date for ${staff.name}`}
                value={newOffDate}
                onChange={(e) => setNewOffDate(e.target.value)}
                className="rounded-[2px] border border-[#e2d7cf] bg-[#ffffff] px-2 py-1 font-mono-num text-[#241419]"
              />
              <input
                aria-label={`Day off reason for ${staff.name}`}
                value={newOffReason}
                onChange={(e) => setNewOffReason(e.target.value)}
                placeholder="Reason"
                className="w-28 rounded-[2px] border border-[#e2d7cf] bg-[#ffffff] px-2 py-1 text-[#241419]"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newOffDate) return;
                  if (!daysOff.some((d) => d.date === newOffDate)) {
                    setDaysOff([...daysOff, { date: newOffDate, reason: newOffReason || "Day off" }]);
                  }
                  setNewOffDate("");
                }}
                className="rounded-[2px] border border-[#e2d7cf] bg-[#f4efe8] px-2.5 py-1 font-medium text-[#241419] transition hover:bg-[#e2d7cf]/50"
              >
                Add day off
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function StaffManagerClient({ initialStaff }: { initialStaff: StaffItem[] }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [roleTitle, setRoleTitle] = useState("Barber");
  const [bio, setBio] = useState("");
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  async function handleAddStaff(e: React.FormEvent) {
    e.preventDefault();
    setAdding(true);
    setAddError(null);
    try {
      const res = await fetch("/api/dashboard/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, roleTitle, bio }),
      });
      if (res.ok) {
        setName("");
        setBio("");
        router.refresh();
      } else {
        const data = await res.json();
        setAddError(data.error ?? "Could not add staff member.");
      }
    } catch {
      setAddError("Network error adding staff member.");
    } finally {
      setAdding(false);
    }
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleAddStaff}
        className="rounded-sm border border-[#e2d7cf] bg-[#ffffff] p-5"
      >
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[180px] flex-1">
            <label
              htmlFor="staff-new-name"
              className="block text-xs font-medium text-[#6f5f63]"
            >
              Staff member name
            </label>
            <input
              id="staff-new-name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Tomasz Nowak"
              className="mt-1 w-full rounded-sm border border-[#e2d7cf] bg-[#ffffff] px-3 py-2 text-sm text-[#241419] focus:border-[#5c1a24] focus:outline-none"
            />
          </div>
          <div className="w-44">
            <label
              htmlFor="staff-new-role"
              className="block text-xs font-medium text-[#6f5f63]"
            >
              Role
            </label>
            <input
              id="staff-new-role"
              required
              value={roleTitle}
              onChange={(e) => setRoleTitle(e.target.value)}
              className="mt-1 w-full rounded-sm border border-[#e2d7cf] bg-[#ffffff] px-3 py-2 text-sm text-[#241419] focus:border-[#5c1a24] focus:outline-none"
            />
          </div>
          <div className="min-w-[200px] flex-1">
            <label
              htmlFor="staff-new-bio"
              className="block text-xs font-medium text-[#6f5f63]"
            >
              Short bio
            </label>
            <input
              id="staff-new-bio"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Specialties or notes"
              className="mt-1 w-full rounded-sm border border-[#e2d7cf] bg-[#ffffff] px-3 py-2 text-sm text-[#241419] focus:border-[#5c1a24] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={adding}
            className="rounded-sm bg-[#5c1a24] px-4 py-2 text-sm font-semibold text-[#fbf9f6] transition hover:bg-[#47131c] disabled:opacity-50"
          >
            {adding ? "Adding..." : "Add staff"}
          </button>
        </div>
        {addError && (
          <p
            role="alert"
            className="mt-3 rounded-[2px] border border-[#5c1a24]/30 bg-[#5c1a24]/10 px-3 py-1.5 text-xs text-[#5c1a24]"
          >
            {addError}
          </p>
        )}
      </form>

      <div className="space-y-5">
        {initialStaff.map((member) => (
          <StaffEditorCard key={member.id} staff={member} />
        ))}
      </div>
    </div>
  );
}
