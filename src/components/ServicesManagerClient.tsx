"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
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
  const [depositError, setDepositError] = useState<string | null>(null);
  const [optimisticActive, setOptimisticActive] = useState<Record<string, boolean>>({});
  const [toggleAnim, setToggleAnim] = useState<Record<string, "on" | "off">>({});
  const inFlightRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    setOptimisticActive((prev) => {
      const next: Record<string, boolean> = {};
      for (const [id, val] of Object.entries(prev)) {
        if (inFlightRef.current.has(id)) {
          next[id] = val;
        }
      }
      return Object.keys(next).length === Object.keys(prev).length ? prev : next;
    });
  }, [initialServices]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const priceCents = Math.round(Number(priceDollars) * 100);
    const depositCents = Math.round(Number(depositDollars) * 100);

    if (
      Number.isFinite(priceCents) &&
      Number.isFinite(depositCents) &&
      depositCents > priceCents
    ) {
      setDepositError(
        "Deposit cannot be greater than the price. Lower the deposit or raise the price."
      );
      return;
    }

    setDepositError(null);
    setSaving(true);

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
    const currentActive = optimisticActive[service.id] ?? service.isActive;
    const nextActive = !currentActive;

    inFlightRef.current.add(service.id);
    setOptimisticActive((prev) => ({ ...prev, [service.id]: nextActive }));
    setToggleAnim((prev) => ({ ...prev, [service.id]: nextActive ? "on" : "off" }));

    try {
      const res = await fetch(`/api/dashboard/services/${service.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: nextActive }),
      });
      if (!res.ok) {
        setOptimisticActive((prev) => ({ ...prev, [service.id]: currentActive }));
        setToggleAnim((prev) => ({
          ...prev,
          [service.id]: currentActive ? "on" : "off",
        }));
        return;
      }
      router.refresh();
    } catch {
      setOptimisticActive((prev) => ({ ...prev, [service.id]: currentActive }));
      setToggleAnim((prev) => ({
        ...prev,
        [service.id]: currentActive ? "on" : "off",
      }));
    } finally {
      inFlightRef.current.delete(service.id);
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-12 lg:items-start">
      <div className="sw-card p-4 sm:p-[18px] lg:col-span-7">
        <div className="flex items-center justify-between gap-2 pb-4">
          <div>
            <h2 className="text-[17px] font-medium tracking-[-0.015em] text-[#16141f]">
              Current Services
            </h2>
            <p className="mt-0.5 text-[12.5px] text-[#5c5969]">
              Toggle visibility to show or hide services on your public booking page.
            </p>
          </div>
          <span className="rounded-full bg-[#faf0f4] px-3 py-1 font-mono-num text-[12px] font-semibold text-[#ad4278]">
            {initialServices.length} total
          </span>
        </div>

        <div className="space-y-2.5">
          {initialServices.map((service) => {
            const isActive = optimisticActive[service.id] ?? service.isActive;
            const anim = toggleAnim[service.id];
            return (
              <div
                key={service.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-[16px] bg-[#f5f3f7] px-4 py-3.5 transition-all duration-300 ease-out hover:bg-[#efebf3]"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-[#16141f]">{service.name}</p>
                    {!isActive && (
                      <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#5c5969]">
                        Hidden
                      </span>
                    )}
                  </div>
                  {service.description && (
                    <p className="mt-0.5 text-[12.5px] text-[#5c5969]">
                      {service.description}
                    </p>
                  )}
                  <p className="mt-1.5 font-mono-num text-[12px] text-[#5c5969]">
                    {formatDuration(service.durationMinutes)} ·{" "}
                    <span className="font-semibold text-[#16141f]">
                      {formatMoney(service.priceCents, currency)}
                    </span>{" "}
                    total ·{" "}
                    <span className="font-semibold text-[#ad4278]">
                      {formatMoney(service.depositCents, currency)} deposit
                    </span>
                  </p>
                </div>

                <div className="flex items-center gap-2.5">
                  <span className="w-12 text-right font-mono-num text-[11.5px] font-medium text-[#5c5969]">
                    {isActive ? "Visible" : "Hidden"}
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isActive}
                    aria-label={`Service visible on booking page for ${service.name}`}
                    onClick={() => handleToggle(service)}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border p-[2px] transition-all duration-300 ease-out ${
                      isActive
                        ? "border-[#ad4278] bg-[#ad4278]"
                        : "border-[#d8d3de] bg-[#e2dde8]"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none block h-[18px] w-[18px] rounded-full bg-white shadow-sm ${
                        anim === "on"
                          ? "slotwise-switch-on"
                          : anim === "off"
                            ? "slotwise-switch-off"
                            : isActive
                              ? "translate-x-[20px]"
                              : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <form onSubmit={handleAdd} className="sw-card p-5 sm:p-6 lg:col-span-5">
        <div className="pb-4">
          <h2 className="text-[17px] font-medium tracking-[-0.015em] text-[#16141f]">
            Add a Service
          </h2>
          <p className="mt-0.5 text-[12.5px] text-[#5c5969]">
            New services appear immediately on your public booking page.
          </p>
        </div>

        <div className="space-y-4">
          <div>
            <label
              htmlFor="service-name"
              className="block text-[12.5px] font-medium text-[#16141f]"
            >
              Service name
            </label>
            <input
              id="service-name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Straight-Razor Shave"
              className="mt-1.5 w-full rounded-[14px] border border-[#e5e1ea] bg-[#f5f3f7] px-3.5 py-2.5 text-[13.5px] text-[#16141f] focus:bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="service-description"
              className="block text-[12.5px] font-medium text-[#16141f]"
            >
              Description
            </label>
            <textarea
              id="service-description"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Warm lather, two-pass shave, and cold towel finish."
              className="mt-1.5 w-full rounded-[14px] border border-[#e5e1ea] bg-[#f5f3f7] px-3.5 py-2.5 text-[13.5px] text-[#16141f] focus:bg-white"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label
                htmlFor="service-duration"
                className="block text-[12px] font-medium text-[#5c5969]"
              >
                Duration (m)
              </label>
              <input
                id="service-duration"
                type="number"
                min={10}
                max={360}
                step={5}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="mt-1.5 w-full rounded-[14px] border border-[#e5e1ea] bg-[#f5f3f7] px-3 py-2 font-mono-num text-[13.5px] text-[#16141f] focus:bg-white"
              />
            </div>
            <div>
              <label
                htmlFor="service-price"
                className="block text-[12px] font-medium text-[#5c5969]"
              >
                Price ($)
              </label>
              <input
                id="service-price"
                type="number"
                min={0}
                step="0.01"
                value={priceDollars}
                onChange={(e) => {
                  setPriceDollars(e.target.value);
                  if (depositError) setDepositError(null);
                }}
                className="mt-1.5 w-full rounded-[14px] border border-[#e5e1ea] bg-[#f5f3f7] px-3 py-2 font-mono-num text-[13.5px] text-[#16141f] focus:bg-white"
              />
            </div>
            <div>
              <label
                htmlFor="service-deposit"
                className="block text-[12px] font-medium text-[#5c5969]"
              >
                Deposit ($)
              </label>
              <input
                id="service-deposit"
                type="number"
                min={0}
                step="0.01"
                value={depositDollars}
                aria-invalid={depositError ? true : undefined}
                aria-describedby={depositError ? "service-deposit-error" : undefined}
                onChange={(e) => {
                  setDepositDollars(e.target.value);
                  if (depositError) setDepositError(null);
                }}
                className={`mt-1.5 w-full rounded-[14px] border bg-[#f5f3f7] px-3 py-2 font-mono-num text-[13.5px] text-[#16141f] focus:bg-white ${
                  depositError ? "border-[#dc2626]" : "border-[#e5e1ea]"
                }`}
              />
            </div>
          </div>

          {depositError && (
            <p
              id="service-deposit-error"
              className="rounded-[14px] bg-[#fef2f2] px-3.5 py-2 text-[12.5px] text-[#dc2626]"
            >
              {depositError}
            </p>
          )}

          {error && (
            <p
              role="alert"
              className="rounded-[14px] bg-[#fef2f2] px-3.5 py-2 text-[12.5px] text-[#dc2626]"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-2xl bg-[#3a1b2d] px-4 text-[13.5px] font-medium text-white transition-all duration-300 ease-out hover:bg-[#4e253d] disabled:opacity-50"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {saving ? "Adding..." : "Add service"}
          </button>
        </div>
      </form>
    </div>
  );
}
