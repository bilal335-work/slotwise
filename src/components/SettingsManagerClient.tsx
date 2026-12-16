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
      <div className="rounded-[3px] border border-line bg-surface p-6">
        <h2 className="text-xl font-bold font-bold tracking-tight text-ink">
          Shop profile
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="settings-name"
              className="block text-xs font-medium text-ink-2"
            >
              Business name
            </label>
            <input
              id="settings-name"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="mt-1 w-full rounded-[3px] border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-teal"
            />
          </div>
          <div>
            <label
              htmlFor="settings-category"
              className="block text-xs font-medium text-ink-2"
            >
              Category
            </label>
            <input
              id="settings-category"
              required
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="mt-1 w-full rounded-[3px] border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-teal"
            />
          </div>
          <div className="sm:col-span-2">
            <label
              htmlFor="settings-description"
              className="block text-xs font-medium text-ink-2"
            >
              Description
            </label>
            <textarea
              id="settings-description"
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="mt-1 w-full rounded-[3px] border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-teal"
            />
          </div>
          <div>
            <label
              htmlFor="settings-address"
              className="block text-xs font-medium text-ink-2"
            >
              Address
            </label>
            <input
              id="settings-address"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="mt-1 w-full rounded-[3px] border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-teal"
            />
          </div>
          <div>
            <label
              htmlFor="settings-phone"
              className="block text-xs font-medium text-ink-2"
            >
              Phone
            </label>
            <input
              id="settings-phone"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="mt-1 w-full rounded-[3px] border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-teal"
            />
          </div>
        </div>
      </div>

      <div className="rounded-[3px] border border-line bg-surface p-6">
        <h2 className="text-xl font-bold font-bold tracking-tight text-ink">
          Scheduling &amp; cancellation policy
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="settings-timezone"
              className="block text-xs font-medium text-ink-2"
            >
              IANA Timezone
            </label>
            <input
              id="settings-timezone"
              required
              value={form.timezone}
              onChange={(e) => setForm({ ...form, timezone: e.target.value })}
              className="mt-1 w-full rounded-[3px] border border-line bg-surface px-3 py-2 font-mono-num text-sm text-ink focus:border-teal"
            />
          </div>
          <div>
            <label
              htmlFor="settings-slot-interval"
              className="block text-xs font-medium text-ink-2"
            >
              Slot interval (minutes)
            </label>
            <input
              id="settings-slot-interval"
              type="number"
              min={5}
              max={60}
              step={5}
              value={form.slotIntervalMinutes}
              onChange={(e) =>
                setForm({ ...form, slotIntervalMinutes: Number(e.target.value) })
              }
              className="mt-1 w-full rounded-[3px] border border-line bg-surface px-3 py-2 font-mono-num text-sm text-ink focus:border-teal"
            />
          </div>
          <div>
            <label
              htmlFor="settings-buffer"
              className="block text-xs font-medium text-ink-2"
            >
              Buffer between appointments (minutes)
            </label>
            <input
              id="settings-buffer"
              type="number"
              min={0}
              max={60}
              value={form.bufferMinutes}
              onChange={(e) =>
                setForm({ ...form, bufferMinutes: Number(e.target.value) })
              }
              className="mt-1 w-full rounded-[3px] border border-line bg-surface px-3 py-2 font-mono-num text-sm text-ink focus:border-teal"
            />
          </div>
          <div>
            <label
              htmlFor="settings-min-notice"
              className="block text-xs font-medium text-ink-2"
            >
              Minimum notice (minutes)
            </label>
            <input
              id="settings-min-notice"
              type="number"
              min={0}
              max={10080}
              value={form.minNoticeMinutes}
              onChange={(e) =>
                setForm({ ...form, minNoticeMinutes: Number(e.target.value) })
              }
              className="mt-1 w-full rounded-[3px] border border-line bg-surface px-3 py-2 font-mono-num text-sm text-ink focus:border-teal"
            />
          </div>
          <div>
            <label
              htmlFor="settings-max-advance"
              className="block text-xs font-medium text-ink-2"
            >
              Max advance booking (days)
            </label>
            <input
              id="settings-max-advance"
              type="number"
              min={1}
              max={180}
              value={form.maxAdvanceDays}
              onChange={(e) =>
                setForm({ ...form, maxAdvanceDays: Number(e.target.value) })
              }
              className="mt-1 w-full rounded-[3px] border border-line bg-surface px-3 py-2 font-mono-num text-sm text-ink focus:border-teal"
            />
          </div>
          <div>
            <label
              htmlFor="settings-cancel-window"
              className="block text-xs font-medium text-ink-2"
            >
              Free cancel / reschedule cutoff (hours)
            </label>
            <input
              id="settings-cancel-window"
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
              className="mt-1 w-full rounded-[3px] border border-line bg-surface px-3 py-2 font-mono-num text-sm text-ink focus:border-teal"
            />
          </div>
        </div>
      </div>

      <div className="rounded-[3px] border border-line bg-surface-2 p-5 text-sm">
        <p className="font-semibold text-ink">Payment mode: {paymentModeLabel}</p>
        <p className="mt-1 text-xs text-ink-2">
          Deposits run in Demo Payment Mode by default with zero API keys. Set{" "}
          <code className="font-mono-num">STRIPE_SECRET_KEY</code> and{" "}
          <code className="font-mono-num">NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY</code> in{" "}
          <code className="font-mono-num">.env</code> to switch to Stripe test keys.
        </p>
      </div>

      {message && (
        <p
          role="status"
          className="rounded-[3px] border border-accent/60 bg-surface-2 px-3 py-2 text-sm text-ink"
        >
          {message}
        </p>
      )}
      {error && (
        <p
          role="alert"
          className="rounded-[3px] border border-teal/30 bg-accent/10 px-3 py-2 text-sm text-accent"
        >
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={saving}
        className="rounded-[3px] bg-accent px-5 py-2.5 text-sm font-semibold text-paper transition hover:bg-accent-hover disabled:opacity-50"
      >
        {saving ? "Saving..." : "Save settings"}
      </button>
    </form>
  );
}
