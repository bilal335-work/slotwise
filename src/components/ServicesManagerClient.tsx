"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatDuration, formatMoney } from "@/lib/format";

interface ServiceItem {
  id: string;
  name: string;
  description: string;
  durationMinutes: number;
  priceCents: number;
  depositCents: number;
  isActive: boolean;
}

export function ServicesManagerClient({
  initialServices,
  currency,
}: {
  initialServices: ServiceItem[];
  currency: string;
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [durationMinutes, setDurationMinutes] = useState(45);
  const [priceDollars, setPriceDollars] = useState("45");
  const [depositDollars, setDepositDollars] = useState("15");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const priceCents = Math.round(Number(priceDollars) * 100);
    const depositCents = Math.round(Number(depositDollars) * 100);

    try {
      const res = await fetch("/api/dashboard/services", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          description,
          durationMinutes: Number(durationMinutes),
          priceCents,
          depositCents,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not add service.");
        setSaving(false);
        return;
      }
      setName("");
      setDescription("");
      setSaving(false);
      router.refresh();
    } catch {
      setError("Network error saving service.");
      setSaving(false);
    }
  }

  async function handleToggle(service: ServiceItem) {
    await fetch(`/api/dashboard/services/${service.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !service.isActive }),
    });
    router.refresh();
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
      <div className="rounded-lg border border-[#ddd5c7] bg-[#fffdf9] lg:col-span-7">
        <div className="border-b border-[#ddd5c7] px-6 py-4">
          <h2 className="font-display text-xl font-semibold">Current services</h2>
        </div>

        <div className="divide-y divide-[#eee7db]">
          {initialServices.map((service) => (
            <div
              key={service.id}
              className="flex flex-wrap items-center justify-between gap-4 px-6 py-4"
            >
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-semibold">{service.name}</p>
                  {!service.isActive && (
                    <span className="rounded bg-[#f2ece1] px-2 py-0.5 text-[11px] text-[#57534e]">
                      Hidden
                    </span>
                  )}
                </div>
                {service.description && (
                  <p className="mt-0.5 text-xs text-[#57534e]">{service.description}</p>
                )}
                <p className="mt-1 font-mono-num text-xs text-[#57534e]">
                  {formatDuration(service.durationMinutes)} ·{" "}
                  {formatMoney(service.priceCents, currency)} total ·{" "}
                  {formatMoney(service.depositCents, currency)} deposit
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleToggle(service)}
                className="rounded border border-[#ddd5c7] px-3 py-1.5 text-xs font-medium hover:bg-[#f2ece1]"
              >
                {service.isActive ? "Hide" : "Activate"}
              </button>
            </div>
          ))}
        </div>
      </div>

      <form
        onSubmit={handleAdd}
        className="rounded-lg border border-[#ddd5c7] bg-[#fffdf9] p-6 lg:col-span-5"
      >
        <h2 className="font-display text-xl font-semibold">Add a service</h2>
        <div className="mt-4 space-y-4">
          <div>
            <label className="block text-sm font-medium">Service name</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Straight-Razor Shave"
              className="mt-1 w-full rounded-md border border-[#ddd5c7] bg-[#fffdf9] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium">Description</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Warm lather, two-pass shave, and cold towel finish."
              className="mt-1 w-full rounded-md border border-[#ddd5c7] bg-[#fffdf9] px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#57534e]">
                Duration (min)
              </label>
              <input
                type="number"
                min={10}
                max={360}
                step={5}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="mt-1 w-full rounded-md border border-[#ddd5c7] bg-[#fffdf9] px-2.5 py-2 font-mono-num text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#57534e]">
                Price ($)
              </label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={priceDollars}
                onChange={(e) => setPriceDollars(e.target.value)}
                className="mt-1 w-full rounded-md border border-[#ddd5c7] bg-[#fffdf9] px-2.5 py-2 font-mono-num text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#57534e]">
                Deposit ($)
              </label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={depositDollars}
                onChange={(e) => setDepositDollars(e.target.value)}
                className="mt-1 w-full rounded-md border border-[#ddd5c7] bg-[#fffdf9] px-2.5 py-2 font-mono-num text-sm"
              />
            </div>
          </div>

          {error && (
            <p className="rounded border border-[#a84225]/30 bg-[#a84225]/10 px-3 py-2 text-xs text-[#a84225]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-md bg-[#1c1917] px-4 py-2.5 text-sm font-semibold text-[#faf6ef] hover:bg-[#332e2a] disabled:opacity-50"
          >
            {saving ? "Adding..." : "Add service"}
          </button>
        </div>
      </form>
    </div>
  );
}
