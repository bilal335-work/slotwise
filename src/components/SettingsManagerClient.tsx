"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface BusinessSettings {
  name: string;
  category: string;
  description: string;
  address: string;
  phone: string;
  timezone: string;
  slotIntervalMinutes: number;
  bufferMinutes: number;
  minNoticeMinutes: number;
  maxAdvanceDays: number;
  cancellationWindowHours: number;
}

export function SettingsManagerClient({
  initialSettings,
  paymentModeLabel,
}: {
  initialSettings: BusinessSettings;
  paymentModeLabel: string;
}) {
  const router = useRouter();
  const [form, setForm] = useState(initialSettings);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      const res = await fetch("/api/dashboard/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not save settings.");
      } else {
        setMessage("Settings updated.");
        router.refresh();
      }
    } catch {
      setError("Network error saving settings.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-3xl space-y-6">
      <div className="rounded-lg border border-[#ddd5c7] bg-[#fffdf9] p-6">
        <h2 className="font-display text-xl font-semibold">Shop profile</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-[#57534e]">
              Business name
            </label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="mt-1 w-full rounded-md border border-[#ddd5c7] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#57534e]">
              Category
            </label>
            <input
              required
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="mt-1 w-full rounded-md border border-[#ddd5c7] px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#57534e]">
              Description
            </label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="mt-1 w-full rounded-md border border-[#ddd5c7] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#57534e]">Address</label>
            <input
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="mt-1 w-full rounded-md border border-[#ddd5c7] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#57534e]">Phone</label>
            <input
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="mt-1 w-full rounded-md border border-[#ddd5c7] px-3 py-2 text-sm"
            />
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-[#ddd5c7] bg-[#fffdf9] p-6">
        <h2 className="font-display text-xl font-semibold">
          Scheduling &amp; cancellation policy
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-[#57534e]">
              IANA Timezone
            </label>
            <input
              required
              value={form.timezone}
              onChange={(e) => setForm({ ...form, timezone: e.target.value })}
              className="mt-1 w-full rounded-md border border-[#ddd5c7] px-3 py-2 font-mono-num text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#57534e]">
              Slot interval (minutes)
            </label>
            <input
              type="number"
              min={5}
              max={60}
              step={5}
              value={form.slotIntervalMinutes}
              onChange={(e) =>
                setForm({ ...form, slotIntervalMinutes: Number(e.target.value) })
              }
              className="mt-1 w-full rounded-md border border-[#ddd5c7] px-3 py-2 font-mono-num text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#57534e]">
              Buffer between appointments (minutes)
            </label>
            <input
              type="number"
              min={0}
              max={60}
              value={form.bufferMinutes}
              onChange={(e) =>
                setForm({ ...form, bufferMinutes: Number(e.target.value) })
              }
              className="mt-1 w-full rounded-md border border-[#ddd5c7] px-3 py-2 font-mono-num text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#57534e]">
              Minimum notice (minutes)
            </label>
            <input
              type="number"
              min={0}
              max={10080}
              value={form.minNoticeMinutes}
              onChange={(e) =>
                setForm({ ...form, minNoticeMinutes: Number(e.target.value) })
              }
              className="mt-1 w-full rounded-md border border-[#ddd5c7] px-3 py-2 font-mono-num text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#57534e]">
              Max advance booking (days)
            </label>
            <input
              type="number"
              min={1}
              max={180}
              value={form.maxAdvanceDays}
              onChange={(e) =>
                setForm({ ...form, maxAdvanceDays: Number(e.target.value) })
              }
              className="mt-1 w-full rounded-md border border-[#ddd5c7] px-3 py-2 font-mono-num text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#57534e]">
              Free cancel / reschedule cutoff (hours)
            </label>
            <input
              type="number"
              min={0}
              max={168}
              value={form.cancellationWindowHours}
              onChange={(e) =>
                setForm({
                  ...form,
                  cancellationWindowHours: Number(e.target.value),
                })
              }
              className="mt-1 w-full rounded-md border border-[#ddd5c7] px-3 py-2 font-mono-num text-sm"
            />
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-[#ddd5c7] bg-[#f2ece1] p-5 text-sm">
        <p className="font-semibold">Payment mode: {paymentModeLabel}</p>
        <p className="mt-1 text-xs text-[#57534e]">
          Deposits run in Demo Payment Mode by default with zero API keys. Set{" "}
          <code className="font-mono-num">STRIPE_SECRET_KEY</code> and{" "}
          <code className="font-mono-num">NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY</code> in{" "}
          <code className="font-mono-num">.env</code> to switch to Stripe test keys.
        </p>
      </div>

      {message && (
        <p className="rounded border border-[#214e3e]/30 bg-[#214e3e]/10 px-3 py-2 text-sm text-[#214e3e]">
          {message}
        </p>
      )}
      {error && (
        <p className="rounded border border-[#a84225]/30 bg-[#a84225]/10 px-3 py-2 text-sm text-[#a84225]">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={saving}
        className="rounded-md bg-[#1c1917] px-5 py-2.5 text-sm font-semibold text-[#faf6ef] hover:bg-[#332e2a] disabled:opacity-50"
      >
        {saving ? "Saving..." : "Save settings"}
      </button>
    </form>
  );
}
