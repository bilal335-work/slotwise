"use client";

import { useEffect, useRef, useState } from "react";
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
    <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
      <div className="rounded-[3px] border border-line bg-surface lg:col-span-7">
        <div className="border-b border-line px-6 py-4">
          <h2 className="text-xl font-bold font-bold tracking-tight text-ink">
            Current services
          </h2>
        </div>

        <div className="divide-y divide-line">
          {initialServices.map((service) => {
            const isActive = optimisticActive[service.id] ?? service.isActive;
            const anim = toggleAnim[service.id];
            return (
              <div
                key={service.id}
                className="flex flex-wrap items-center justify-between gap-4 px-6 py-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-ink">{service.name}</p>
                    {!isActive && (
                      <span className="rounded-[3px] border border-line bg-surface-2 px-1.5 py-0.5 text-[11px] text-ink-2">
                        Hidden
                      </span>
                    )}
                  </div>
                  {service.description && (
                    <p className="mt-0.5 text-xs text-ink-2">{service.description}</p>
                  )}
                  <p className="mt-1 font-mono-num text-xs text-ink-2">
                    {formatDuration(service.durationMinutes)} ·{" "}
                    {formatMoney(service.priceCents, currency)} total ·{" "}
                    {formatMoney(service.depositCents, currency)} deposit
                  </p>
                </div>

                <div className="flex items-center gap-2.5">
                  <span className="w-11 text-right font-mono-num text-[11px] font-medium text-ink-2">
                    {isActive ? "Visible" : "Hidden"}
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isActive}
                    aria-label={`Service visible on booking page for ${service.name}`}
                    onClick={() => handleToggle(service)}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border p-[2px] transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal ${
                      isActive
                        ? "border-teal bg-teal"
                        : "border-line bg-surface-2 hover:border-ink/30"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none block h-[18px] w-[18px] rounded-full ${
                        isActive ? "bg-paper" : "bg-ink-2"
                      } ${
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

      <form
        onSubmit={handleAdd}
        className="rounded-[3px] border border-line bg-surface p-6 lg:col-span-5"
      >
        <h2 className="text-xl font-bold font-bold tracking-tight text-ink">
          Add a service
        </h2>
        <div className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="service-name"
              className="block text-sm font-medium text-ink"
            >
              Service name
            </label>
            <input
              id="service-name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Straight-Razor Shave"
              className="mt-1 w-full rounded-[3px] border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-teal"
            />
          </div>

          <div>
            <label
              htmlFor="service-description"
              className="block text-sm font-medium text-ink"
            >
              Description
            </label>
            <textarea
              id="service-description"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Warm lather, two-pass shave, and cold towel finish."
              className="mt-1 w-full rounded-[3px] border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-teal"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label
                htmlFor="service-duration"
                className="block text-xs font-medium text-ink-2"
              >
                Duration (min)
              </label>
              <input
                id="service-duration"
                type="number"
                min={10}
                max={360}
                step={5}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="mt-1 w-full rounded-[3px] border border-line bg-surface px-2.5 py-2 font-mono-num text-sm text-ink focus:border-teal"
              />
            </div>
            <div>
              <label
                htmlFor="service-price"
                className="block text-xs font-medium text-ink-2"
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
                className="mt-1 w-full rounded-[3px] border border-line bg-surface px-2.5 py-2 font-mono-num text-sm text-ink focus:border-teal"
              />
            </div>
            <div>
              <label
                htmlFor="service-deposit"
                className="block text-xs font-medium text-ink-2"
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
                className={`mt-1 w-full rounded-[3px] border bg-surface px-2.5 py-2 font-mono-num text-sm text-ink focus:border-teal ${
                  depositError ? "border-teal" : "border-line"
                }`}
              />
            </div>
          </div>

          {depositError && (
            <p id="service-deposit-error" className="text-xs text-accent">
              {depositError}
            </p>
          )}

          {error && (
            <p
              role="alert"
              className="rounded-[3px] border border-teal/30 bg-teal/10 px-3 py-2 text-xs text-accent"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-[3px] bg-accent px-4 py-2.5 text-sm font-semibold text-on-accent transition hover:bg-accent-hover disabled:opacity-50"
          >
            {saving ? "Adding..." : "Add service"}
          </button>
        </div>
      </form>
    </div>
  );
}
