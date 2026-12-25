"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Save } from "lucide-react";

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
    <form onSubmit={handleSubmit} className="grid gap-4 lg:grid-cols-12 lg:items-start">
      <div className="space-y-4 lg:col-span-8">
        <div className="sw-card p-5 sm:p-6">
          <div className="pb-4">
            <h2 className="text-[17px] font-medium tracking-[-0.015em] text-[#16141f]">
              Shop Profile
            </h2>
            <p className="mt-0.5 text-[12.5px] text-[#5c5969]">
              Shown at the top of your public booking page and customer manage links.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="settings-name"
                className="block text-[12.5px] font-medium text-[#16141f]"
              >
                Business name
              </label>
              <input
                id="settings-name"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="mt-1.5 w-full rounded-[14px] border border-[#e5e1ea] bg-[#f5f3f7] px-3.5 py-2.5 text-[13.5px] text-[#16141f] focus:bg-white"
              />
            </div>
            <div>
              <label
                htmlFor="settings-category"
                className="block text-[12.5px] font-medium text-[#16141f]"
              >
                Category
              </label>
              <input
                id="settings-category"
                required
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="mt-1.5 w-full rounded-[14px] border border-[#e5e1ea] bg-[#f5f3f7] px-3.5 py-2.5 text-[13.5px] text-[#16141f] focus:bg-white"
              />
            </div>
            <div className="sm:col-span-2">
              <label
                htmlFor="settings-description"
                className="block text-[12.5px] font-medium text-[#16141f]"
              >
                Description
              </label>
              <textarea
                id="settings-description"
                rows={2}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="mt-1.5 w-full rounded-[14px] border border-[#e5e1ea] bg-[#f5f3f7] px-3.5 py-2.5 text-[13.5px] text-[#16141f] focus:bg-white"
              />
            </div>
            <div>
              <label
                htmlFor="settings-address"
                className="block text-[12.5px] font-medium text-[#16141f]"
              >
                Address
              </label>
              <input
                id="settings-address"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="mt-1.5 w-full rounded-[14px] border border-[#e5e1ea] bg-[#f5f3f7] px-3.5 py-2.5 text-[13.5px] text-[#16141f] focus:bg-white"
              />
            </div>
            <div>
              <label
                htmlFor="settings-phone"
                className="block text-[12.5px] font-medium text-[#16141f]"
              >
                Phone
              </label>
              <input
                id="settings-phone"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="mt-1.5 w-full rounded-[14px] border border-[#e5e1ea] bg-[#f5f3f7] px-3.5 py-2.5 text-[13.5px] text-[#16141f] focus:bg-white"
              />
            </div>
          </div>
        </div>

        <div className="sw-card p-5 sm:p-6">
          <div className="pb-4">
            <h2 className="text-[17px] font-medium tracking-[-0.015em] text-[#16141f]">
              Scheduling &amp; Cancellation Policy
            </h2>
            <p className="mt-0.5 text-[12.5px] text-[#5c5969]">
              Applied automatically by the availability engine and deposit refund rules.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="settings-timezone"
                className="block text-[12.5px] font-medium text-[#16141f]"
              >
                IANA Timezone
              </label>
              <input
                id="settings-timezone"
                required
                value={form.timezone}
                onChange={(e) => setForm({ ...form, timezone: e.target.value })}
                className="mt-1.5 w-full rounded-[14px] border border-[#e5e1ea] bg-[#f5f3f7] px-3.5 py-2.5 font-mono-num text-[13.5px] text-[#16141f] focus:bg-white"
              />
            </div>
            <div>
              <label
                htmlFor="settings-slot-interval"
                className="block text-[12.5px] font-medium text-[#16141f]"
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
                className="mt-1.5 w-full rounded-[14px] border border-[#e5e1ea] bg-[#f5f3f7] px-3.5 py-2.5 font-mono-num text-[13.5px] text-[#16141f] focus:bg-white"
              />
            </div>
            <div>
              <label
                htmlFor="settings-buffer"
                className="block text-[12.5px] font-medium text-[#16141f]"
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
                className="mt-1.5 w-full rounded-[14px] border border-[#e5e1ea] bg-[#f5f3f7] px-3.5 py-2.5 font-mono-num text-[13.5px] text-[#16141f] focus:bg-white"
              />
            </div>
            <div>
              <label
                htmlFor="settings-min-notice"
                className="block text-[12.5px] font-medium text-[#16141f]"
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
                className="mt-1.5 w-full rounded-[14px] border border-[#e5e1ea] bg-[#f5f3f7] px-3.5 py-2.5 font-mono-num text-[13.5px] text-[#16141f] focus:bg-white"
              />
            </div>
            <div>
              <label
                htmlFor="settings-max-advance"
                className="block text-[12.5px] font-medium text-[#16141f]"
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
                className="mt-1.5 w-full rounded-[14px] border border-[#e5e1ea] bg-[#f5f3f7] px-3.5 py-2.5 font-mono-num text-[13.5px] text-[#16141f] focus:bg-white"
              />
            </div>
            <div>
              <label
                htmlFor="settings-cancel-window"
                className="block text-[12.5px] font-medium text-[#16141f]"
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
                className="mt-1.5 w-full rounded-[14px] border border-[#e5e1ea] bg-[#f5f3f7] px-3.5 py-2.5 font-mono-num text-[13.5px] text-[#16141f] focus:bg-white"
              />
            </div>
          </div>
        </div>
      </div>

      <aside className="space-y-4 lg:col-span-4">
        <div className="rounded-[22px] bg-gradient-to-br from-[#3a1b2d] to-[#5a2243] p-6 text-white">
          <p className="text-[15px] font-medium">Payment Configuration</p>
          <p className="mt-1.5 text-[12.5px] leading-relaxed text-white/75">
            Active mode: <strong className="text-white">{paymentModeLabel}</strong>. Set{" "}
            <code className="font-mono-num text-[#f8d0e1]">STRIPE_SECRET_KEY</code> and{" "}
            <code className="font-mono-num text-[#f8d0e1]">
              NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
            </code>{" "}
            in <code className="font-mono-num">.env</code> to charge cards via Stripe.
          </p>
        </div>

        <div className="sw-card p-6">
          <h3 className="text-[15px] font-medium text-[#16141f]">Save Changes</h3>
          <p className="mt-1 text-[12.5px] text-[#5c5969]">
            Updates apply immediately to new availability lookups and customer manage
            links.
          </p>

          {message && (
            <p
              role="status"
              className="mt-4 rounded-[14px] bg-[#ecfdf5] px-3.5 py-2 text-[12.5px] font-medium text-[#209e54]"
            >
              {message}
            </p>
          )}
          {error && (
            <p
              role="alert"
              className="mt-4 rounded-[14px] bg-[#fef2f2] px-3.5 py-2 text-[12.5px] font-medium text-[#dc2626]"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-[#3a1b2d] px-5 text-[13.5px] font-medium text-white transition-all duration-300 ease-out hover:bg-[#4e253d] disabled:opacity-50"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            {saving ? "Saving..." : "Save settings"}
          </button>
        </div>
      </aside>
    </form>
  );
}
