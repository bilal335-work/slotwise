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
      <div className="rounded-sm border border-[#e2d7cf] bg-[#ffffff] lg:col-span-7">
        <div className="border-b border-[#e2d7cf] px-6 py-4">
          <h2 className="font-display text-xl font-bold tracking-tight text-[#241419]">
            Current services
          </h2>
        </div>

        <div className="divide-y divide-[#e2d7cf]">
          {initialServices.map((service) => (
            <div
              key={service.id}
              className="flex flex-wrap items-center justify-between gap-4 px-6 py-4"
            >
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-semibold text-[#241419]">{service.name}</p>
                  {!service.isActive && (
                    <span className="rounded-[2px] border border-[#e2d7cf] bg-[#f4efe8] px-1.5 py-0.5 text-[11px] text-[#6f5f63]">
                      Hidden
                    </span>
                  )}
                </div>
                {service.description && (
                  <p className="mt-0.5 text-xs text-[#6f5f63]">{service.description}</p>
                )}
                <p className="mt-1 font-mono-num text-xs text-[#6f5f63]">
                  {formatDuration(service.durationMinutes)} ·{" "}
                  {formatMoney(service.priceCents, currency)} total ·{" "}
                  {formatMoney(service.depositCents, currency)} deposit
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleToggle(service)}
                className="rounded-[2px] border border-[#e2d7cf] bg-[#ffffff] px-3 py-1.5 text-xs font-medium text-[#241419] transition hover:bg-[#f4efe8]"
              >
                {service.isActive ? "Hide" : "Activate"}
              </button>
            </div>
          ))}
        </div>
      </div>

      <form
        onSubmit={handleAdd}
        className="rounded-sm border border-[#e2d7cf] bg-[#ffffff] p-6 lg:col-span-5"
      >
        <h2 className="font-display text-xl font-bold tracking-tight text-[#241419]">
          Add a service
        </h2>
        <div className="mt-4 space-y-4">
          <div>
            <label className="block text-sm font-medium text-[#241419]">
              Service name
            </label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Straight-Razor Shave"
              className="mt-1 w-full rounded-sm border border-[#e2d7cf] bg-[#ffffff] px-3 py-2 text-sm text-[#241419] focus:border-[#5c1a24] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#241419]">
              Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Warm lather, two-pass shave, and cold towel finish."
              className="mt-1 w-full rounded-sm border border-[#e2d7cf] bg-[#ffffff] px-3 py-2 text-sm text-[#241419] focus:border-[#5c1a24] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#6f5f63]">
                Duration (min)
              </label>
              <input
                type="number"
                min={10}
                max={360}
                step={5}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="mt-1 w-full rounded-sm border border-[#e2d7cf] bg-[#ffffff] px-2.5 py-2 font-mono-num text-sm text-[#241419] focus:border-[#5c1a24] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6f5f63]">
                Price ($)
              </label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={priceDollars}
                onChange={(e) => setPriceDollars(e.target.value)}
                className="mt-1 w-full rounded-sm border border-[#e2d7cf] bg-[#ffffff] px-2.5 py-2 font-mono-num text-sm text-[#241419] focus:border-[#5c1a24] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6f5f63]">
                Deposit ($)
              </label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={depositDollars}
                onChange={(e) => setDepositDollars(e.target.value)}
                className="mt-1 w-full rounded-sm border border-[#e2d7cf] bg-[#ffffff] px-2.5 py-2 font-mono-num text-sm text-[#241419] focus:border-[#5c1a24] focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <p className="rounded-[2px] border border-[#5c1a24]/30 bg-[#5c1a24]/10 px-3 py-2 text-xs text-[#5c1a24]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-sm bg-[#5c1a24] px-4 py-2.5 text-sm font-semibold text-[#fbf9f6] transition hover:bg-[#47131c] disabled:opacity-50"
          >
            {saving ? "Adding..." : "Add service"}
          </button>
        </div>
      </form>
    </div>
  );
}
