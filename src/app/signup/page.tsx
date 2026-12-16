"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Logo } from "@/components/Logo";

const TIMEZONES = [
  "America/Los_Angeles",
  "America/Denver",
  "America/Chicago",
  "America/New_York",
  "Europe/London",
  "Europe/Berlin",
  "Australia/Sydney",
];

const CATEGORIES = [
  "Barber Shop",
  "Clinic",
  "Studio",
  "Repair Shop",
  "Salon",
];

const SETUP_ROWS = [
  { step: "First", label: "Public booking link", detail: "Services and prices" },
  { step: "Then", label: "Deposit rule", detail: "Refund cutoff" },
  { step: "Then", label: "Staff hours", detail: "Breaks and days off" },
  { step: "Then", label: "Reminders", detail: "24h and 2h" },
];

export default function SignupPage() {
  const router = useRouter();
  const [ownerName, setOwnerName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [category, setCategory] = useState("Barber Shop");
  const [timezone, setTimezone] = useState("America/Los_Angeles");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ownerName,
          email,
          password,
          businessName,
          category,
          timezone,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not create account.");
        setSubmitting(false);
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
      setSubmitting(false);
    }
  }

  return (
    <div className="grid min-h-screen bg-paper text-ink lg:grid-cols-12">
      <aside className="flex flex-col justify-between bg-surface-2/60 px-6 py-8 text-ink lg:col-span-5 lg:px-12 lg:py-12">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <Logo size={26} />
            <span className="text-lg font-semibold tracking-tight">
              Slotwise
            </span>
          </Link>

          <p className="mt-10 text-[13px] text-ink-2">
            New shop
          </p>
          <h2 className="mt-2 text-3xl font-semibold leading-[1.15] tracking-tight">
            Put your calendar online with deposit rules built in.
          </h2>
          <p className="mt-4 max-w-[60ch] text-sm leading-relaxed text-ink-2">
            Your booking page, staff hours and deposit rules are ready as soon as
            you create your account.
          </p>

          <div className="mt-8 overflow-hidden rounded-lg bg-surface">
            <div className="border-b border-line px-4 py-2 text-[13px] text-ink-2">
              What you get
            </div>
            <ul className="divide-y divide-line">
              {SETUP_ROWS.map((item, idx) => (
                <li key={item.step} className="flex items-stretch text-xs">
                  <span className="w-16 shrink-0 border-r border-line px-3 py-2.5 font-mono-num text-[13px] text-ink-2">
                    {item.step}
                  </span>
                  <div className="flex flex-1 items-center justify-between gap-2 px-3 py-2.5">
                    <span className="font-medium">
                      {item.label}
                    </span>
                    <span className="font-mono-num text-[13px] text-ink-2">
                      {item.detail}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <p className="mt-8 text-sm text-ink-2">
          Deposits hold appointments and cut down last-minute empty chairs.
        </p>
      </aside>

      <main className="flex items-center justify-center px-4 py-12 sm:px-8 lg:col-span-7">
        <div className="w-full max-w-md rounded-lg bg-surface p-6 sm:p-8">
          <p className="text-[13px] text-ink-2">
            Shop setup
          </p>
          <h1 className="mt-1.5 text-2xl font-semibold tracking-tight">
            Create your shop account
          </h1>
          <p className="mt-2 text-sm text-ink-2">
            You&apos;ll get a public booking page and owner calendar right away.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                className="block text-sm font-medium text-ink"
                htmlFor="ownerName"
              >
                Your name
              </label>
              <input
                id="ownerName"
                required
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="Elena Vasquez"
                className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-teal focus:outline-2 focus:outline-offset-0 focus:outline-accent"
              />
            </div>

            <div>
              <label
                className="block text-sm font-medium text-ink"
                htmlFor="businessName"
              >
                Business name
              </label>
              <input
                id="businessName"
                required
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="Hawthorne Watch &amp; Clock Repair"
                className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-teal focus:outline-2 focus:outline-offset-0 focus:outline-accent"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  className="block text-sm font-medium text-ink"
                  htmlFor="category"
                >
                  Shop type
                </label>
                <select
                  id="category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-teal focus:outline-2 focus:outline-offset-0 focus:outline-accent"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  className="block text-sm font-medium text-ink"
                  htmlFor="timezone"
                >
                  Timezone
                </label>
                <select
                  id="timezone"
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-teal focus:outline-2 focus:outline-offset-0 focus:outline-accent"
                >
                  {TIMEZONES.map((tz) => (
                    <option key={tz} value={tz}>
                      {tz}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-ink" htmlFor="email">
                Owner email
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="elena@hawthorneclock.co.uk"
                className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-teal focus:outline-2 focus:outline-offset-0 focus:outline-accent"
              />
            </div>

            <div>
              <label
                className="block text-sm font-medium text-ink"
                htmlFor="password"
              >
                Password (8+ characters)
              </label>
              <input
                id="password"
                type="password"
                minLength={8}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-teal focus:outline-2 focus:outline-offset-0 focus:outline-accent"
              />
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-lg border border-danger/35 bg-danger/10 px-3 py-2 text-sm text-danger"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-teal px-4 py-2.5 text-sm font-semibold text-surface transition hover:bg-teal-mid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-60"
            >
              {submitting ? "Creating shop..." : "Create shop account"}
            </button>
          </form>

          <p className="mt-6 border-t border-line pt-4 text-center text-sm text-ink-2">
            Already have a shop?{" "}
            <Link
              href="/login"
              className="font-semibold text-ink underline hover:underline hover:underline-offset-4"
            >
              Sign in
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
