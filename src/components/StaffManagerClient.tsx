"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Save } from "lucide-react";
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
    <section className="sw-card p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f0edf4] pb-4">
        <div>
          <h3 className="text-[17px] font-medium text-[#16141f]">{staff.name}</h3>
          <p className="text-[12.5px] text-[#5c5969]">{staff.roleTitle}</p>
        </div>
        <button
          type="button"
          onClick={saveSchedule}
          disabled={saving}
          className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#3a1b2d] px-4 text-[12.5px] font-medium text-white transition-all duration-300 ease-out hover:bg-[#4e253d] disabled:opacity-50"
        >
          <Save className="h-3.5 w-3.5" aria-hidden="true" />
          {saving ? "Saving..." : "Save schedule"}
        </button>
      </div>

      {message && (
        <p
          role="status"
          className="mt-3 rounded-[14px] bg-[#ecfdf5] px-3.5 py-2 text-[12.5px] font-medium text-[#209e54]"
        >
          {message}
        </p>
      )}
      {error && (
        <p
          role="alert"
          className="mt-3 rounded-[14px] bg-[#fef2f2] px-3.5 py-2 text-[12.5px] font-medium text-[#dc2626]"
        >
          {error}
        </p>
      )}

      <div className="mt-5 grid gap-5 lg:grid-cols-12">
        <div className="sw-inset p-4 lg:col-span-7">
          <p className="mb-3 text-[12px] font-medium text-[#5c5969]">Weekly hours</p>
          <div className="space-y-2">
            {hours.map((h, idx) => {
              const dayName = SHORT_DAY_NAMES[h.dayOfWeek];
              const checkboxId = `staff-${staff.id}-day-${h.dayOfWeek}-working`;
              return (
                <div
                  key={h.dayOfWeek}
                  className="flex flex-wrap items-center gap-3 text-[13px]"
                >
                  <label
                    htmlFor={checkboxId}
                    className="flex w-20 items-center gap-2 font-medium text-[#16141f]"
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
                        className="rounded-full border border-[#e5e1ea] bg-white px-3 py-1 text-[12.5px] text-[#16141f]"
                      />
                      <span className="text-[#8f8c9c]">to</span>
                      <input
                        type="time"
                        aria-label={`${dayName} end time for ${staff.name}`}
                        value={h.endTime}
                        onChange={(e) => {
                          const next = [...hours];
                          next[idx] = { ...h, endTime: e.target.value };
                          setHours(next);
                        }}
                        className="rounded-full border border-[#e5e1ea] bg-white px-3 py-1 text-[12.5px] text-[#16141f]"
                      />
                    </div>
                  ) : (
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-[11.5px] text-[#8f8c9c]">
                      Off
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="space-y-4 lg:col-span-5">
          <div className="sw-inset p-4">
            <p className="mb-3 text-[12px] font-medium text-[#5c5969]">Daily breaks</p>
            {breaks.length === 0 ? (
              <p className="text-[12.5px] text-[#8f8c9c]">No breaks set.</p>
            ) : (
              <div className="space-y-2">
                {breaks.map((brk, idx) => (
                  <div
                    key={`${brk.label}-${idx}`}
                    className="flex flex-wrap items-center gap-2 text-[12px]"
                  >
                    <input
                      aria-label={`Break ${idx + 1} label for ${staff.name}`}
                      value={brk.label}
                      onChange={(e) => {
                        const next = [...breaks];
                        next[idx] = { ...brk, label: e.target.value };
                        setBreaks(next);
                      }}
                      className="w-28 rounded-full border border-[#e5e1ea] bg-white px-3 py-1 text-[#16141f]"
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
                      className="rounded-full border border-[#e5e1ea] bg-white px-2.5 py-1 font-mono-num text-[#16141f]"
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
                      className="rounded-full border border-[#e5e1ea] bg-white px-2.5 py-1 font-mono-num text-[#16141f]"
                    />
                    <button
                      type="button"
                      onClick={() => setBreaks(breaks.filter((_, i) => i !== idx))}
                      className="font-medium text-[#dc2626] hover:underline"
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
              className="mt-2.5 text-[12.5px] font-medium text-[#ad4278] hover:underline"
            >
              + Add break
            </button>
          </div>

          <div className="sw-inset p-4">
            <p className="mb-3 text-[12px] font-medium text-[#5c5969]">Days off</p>
            <div className="space-y-1.5 text-[12.5px]">
              {daysOff.map((d) => (
                <div
                  key={d.date}
                  className="flex items-center justify-between rounded-[12px] bg-white px-3 py-2"
                >
                  <span className="text-[#16141f]">
                    <span className="font-mono-num font-semibold">{d.date}</span> ·{" "}
                    {d.reason}
                  </span>
                  <button
                    type="button"
                    onClick={() => setDaysOff(daysOff.filter((item) => item.date !== d.date))}
                    className="text-[12px] font-medium text-[#dc2626] hover:underline"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
            <div className="mt-2.5 flex flex-wrap gap-2 text-[12px]">
              <input
                type="date"
                aria-label={`Day off date for ${staff.name}`}
                value={newOffDate}
                onChange={(e) => setNewOffDate(e.target.value)}
                className="rounded-full border border-[#e5e1ea] bg-white px-3 py-1 font-mono-num text-[#16141f]"
              />
              <input
                aria-label={`Day off reason for ${staff.name}`}
                value={newOffReason}
                onChange={(e) => setNewOffReason(e.target.value)}
                placeholder="Reason"
                className="w-28 rounded-full border border-[#e5e1ea] bg-white px-3 py-1 text-[#16141f]"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newOffDate) return;
                  if (!daysOff.some((d) => d.date === newOffDate)) {
                    setDaysOff([
                      ...daysOff,
                      { date: newOffDate, reason: newOffReason || "Day off" },
                    ]);
                  }
                  setNewOffDate("");
                }}
                className="rounded-full bg-[#3a1b2d] px-3.5 py-1 font-medium text-white transition-all duration-300 ease-out hover:bg-[#4e253d]"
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
    <div className="space-y-4">
      <form onSubmit={handleAddStaff} className="sw-card p-5">
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[200px] flex-1">
            <label
              htmlFor="staff-new-name"
              className="block text-[12px] font-medium text-[#5c5969]"
            >
              Staff member name
            </label>
            <input
              id="staff-new-name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Tomasz Nowak"
              className="mt-1.5 w-full rounded-[14px] border border-[#e5e1ea] bg-[#f5f3f7] px-3.5 py-2 text-[13.5px] text-[#16141f] focus:bg-white"
            />
          </div>
          <div className="w-44">
            <label
              htmlFor="staff-new-role"
              className="block text-[12px] font-medium text-[#5c5969]"
            >
              Role
            </label>
            <input
              id="staff-new-role"
              required
              value={roleTitle}
              onChange={(e) => setRoleTitle(e.target.value)}
              className="mt-1.5 w-full rounded-[14px] border border-[#e5e1ea] bg-[#f5f3f7] px-3.5 py-2 text-[13.5px] text-[#16141f] focus:bg-white"
            />
          </div>
          <div className="min-w-[200px] flex-1">
            <label
              htmlFor="staff-new-bio"
              className="block text-[12px] font-medium text-[#5c5969]"
            >
              Short bio
            </label>
            <input
              id="staff-new-bio"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Specialties or notes"
              className="mt-1.5 w-full rounded-[14px] border border-[#e5e1ea] bg-[#f5f3f7] px-3.5 py-2 text-[13.5px] text-[#16141f] focus:bg-white"
            />
          </div>
          <button
            type="submit"
            disabled={adding}
            className="inline-flex h-10 items-center gap-1.5 rounded-[14px] bg-[#3a1b2d] px-4 text-[13px] font-medium text-white transition-all duration-300 ease-out hover:bg-[#4e253d] disabled:opacity-50"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {adding ? "Adding..." : "Add staff"}
          </button>
        </div>
        {addError && (
          <p
            role="alert"
            className="mt-3 rounded-[14px] bg-[#fef2f2] px-3.5 py-2 text-[12.5px] text-[#dc2626]"
          >
            {addError}
          </p>
        )}
      </form>

      <div className="space-y-4">
        {initialStaff.map((member) => (
          <StaffEditorCard key={member.id} staff={member} />
        ))}
      </div>
    </div>
  );
}
