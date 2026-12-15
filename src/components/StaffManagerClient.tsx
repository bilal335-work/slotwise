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

  async function saveSchedule() {
    setSaving(true);
    setMessage(null);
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
        setMessage(data.error ?? "Failed to save.");
      }
    } catch {
      setMessage("Network error saving schedule.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="rounded-lg border border-[#ddd5c7] bg-[#fffdf9] p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ddd5c7] pb-4">
        <div>
          <h2 className="font-display text-xl font-semibold">{staff.name}</h2>
          <p className="text-xs text-[#57534e]">{staff.roleTitle}</p>
        </div>
        <button
          type="button"
          onClick={saveSchedule}
          disabled={saving}
          className="rounded-md bg-[#1c1917] px-4 py-2 text-xs font-semibold text-[#faf6ef] hover:bg-[#332e2a] disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save schedule"}
        </button>
      </div>

      {message && (
        <p className="mt-3 text-xs font-medium text-[#214e3e]">{message}</p>
      )}

      <div className="mt-5 grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#57534e]">
            Weekly hours
          </p>
          <div className="space-y-2">
            {hours.map((h, idx) => (
              <div
                key={h.dayOfWeek}
                className="flex flex-wrap items-center gap-3 text-xs"
              >
                <label className="flex w-20 items-center gap-2 font-medium">
                  <input
                    type="checkbox"
                    checked={h.isWorking}
                    onChange={(e) => {
                      const next = [...hours];
                      next[idx] = { ...h, isWorking: e.target.checked };
                      setHours(next);
                    }}
                  />
                  {SHORT_DAY_NAMES[h.dayOfWeek]}
                </label>

                {h.isWorking ? (
                  <div className="flex items-center gap-2 font-mono-num">
                    <input
                      type="time"
                      value={h.startTime}
                      onChange={(e) => {
                        const next = [...hours];
                        next[idx] = { ...h, startTime: e.target.value };
                        setHours(next);
                      }}
                      className="rounded border border-[#ddd5c7] px-2 py-1"
                    />
                    <span>to</span>
                    <input
                      type="time"
                      value={h.endTime}
                      onChange={(e) => {
                        const next = [...hours];
                        next[idx] = { ...h, endTime: e.target.value };
                        setHours(next);
                      }}
                      className="rounded border border-[#ddd5c7] px-2 py-1"
                    />
                  </div>
                ) : (
                  <span className="text-[#57534e]">Off</span>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-5 lg:col-span-5">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#57534e]">
              Daily breaks
            </p>
            {breaks.length === 0 ? (
              <p className="text-xs text-[#57534e]">No breaks set.</p>
            ) : (
              <div className="space-y-2">
                {breaks.map((brk, idx) => (
                  <div
                    key={`${brk.label}-${idx}`}
                    className="flex flex-wrap items-center gap-2 text-xs"
                  >
                    <input
                      value={brk.label}
                      onChange={(e) => {
                        const next = [...breaks];
                        next[idx] = { ...brk, label: e.target.value };
                        setBreaks(next);
                      }}
                      className="w-28 rounded border border-[#ddd5c7] px-2 py-1"
                    />
                    <input
                      type="time"
                      value={brk.startTime}
                      onChange={(e) => {
                        const next = [...breaks];
                        next[idx] = { ...brk, startTime: e.target.value };
                        setBreaks(next);
                      }}
                      className="rounded border border-[#ddd5c7] px-2 py-1 font-mono-num"
                    />
                    <input
                      type="time"
                      value={brk.endTime}
                      onChange={(e) => {
                        const next = [...breaks];
                        next[idx] = { ...brk, endTime: e.target.value };
                        setBreaks(next);
                      }}
                      className="rounded border border-[#ddd5c7] px-2 py-1 font-mono-num"
                    />
                    <button
                      type="button"
                      onClick={() => setBreaks(breaks.filter((_, i) => i !== idx))}
                      className="text-[#a84225] hover:underline"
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
              className="mt-2 text-xs font-medium text-[#1c1917] underline"
            >
              + Add break
            </button>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#57534e]">
              Days off
            </p>
            <div className="space-y-1.5 text-xs">
              {daysOff.map((d) => (
                <div
                  key={d.date}
                  className="flex items-center justify-between rounded border border-[#ddd5c7] bg-[#faf6ef] px-2.5 py-1.5"
                >
                  <span>
                    <span className="font-mono-num font-medium">{d.date}</span> · {d.reason}
                  </span>
                  <button
                    type="button"
                    onClick={() => setDaysOff(daysOff.filter((item) => item.date !== d.date))}
                    className="text-[#a84225] hover:underline"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
            <div className="mt-2 flex flex-wrap gap-2 text-xs">
              <input
                type="date"
                value={newOffDate}
                onChange={(e) => setNewOffDate(e.target.value)}
                className="rounded border border-[#ddd5c7] px-2 py-1 font-mono-num"
              />
              <input
                value={newOffReason}
                onChange={(e) => setNewOffReason(e.target.value)}
                placeholder="Reason"
                className="w-28 rounded border border-[#ddd5c7] px-2 py-1"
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
                className="rounded border border-[#ddd5c7] bg-[#f2ece1] px-2.5 py-1 font-medium"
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

  async function handleAddStaff(e: React.FormEvent) {
    e.preventDefault();
    setAdding(true);
    const res = await fetch("/api/dashboard/staff", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, roleTitle, bio }),
    });
    if (res.ok) {
      setName("");
      setBio("");
      router.refresh();
    }
    setAdding(false);
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleAddStaff}
        className="flex flex-wrap items-end gap-3 rounded-lg border border-[#ddd5c7] bg-[#fffdf9] p-5"
      >
        <div className="min-w-[180px] flex-1">
          <label className="block text-xs font-medium text-[#57534e]">
            Staff member name
          </label>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Tomasz Nowak"
            className="mt-1 w-full rounded-md border border-[#ddd5c7] px-3 py-2 text-sm"
          />
        </div>
        <div className="w-44">
          <label className="block text-xs font-medium text-[#57534e]">Role</label>
          <input
            required
            value={roleTitle}
            onChange={(e) => setRoleTitle(e.target.value)}
            className="mt-1 w-full rounded-md border border-[#ddd5c7] px-3 py-2 text-sm"
          />
        </div>
        <div className="min-w-[200px] flex-1">
          <label className="block text-xs font-medium text-[#57534e]">Short bio</label>
          <input
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Specialties or notes"
            className="mt-1 w-full rounded-md border border-[#ddd5c7] px-3 py-2 text-sm"
          />
        </div>
        <button
          type="submit"
          disabled={adding}
          className="rounded-md bg-[#a84225] px-4 py-2 text-sm font-semibold text-[#fffdf9] hover:bg-[#8c351d] disabled:opacity-50"
        >
          {adding ? "Adding..." : "Add staff"}
        </button>
      </form>

      <div className="space-y-5">
        {initialStaff.map((member) => (
          <StaffEditorCard key={member.id} staff={member} />
        ))}
      </div>
    </div>
  );
}
