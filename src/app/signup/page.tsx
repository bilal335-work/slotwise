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

const SETUP_RULER = [
  { step: "09:00", label: "Public booking link", detail: "Services & prices live" },
  { step: "10:00", label: "Deposit rule", detail: "Hold chair & set refund cutoff" },
  { step: "11:00", label: "Staff columns", detail: "Weekly hours, breaks & days off" },
  { step: "12:00", label: "Reminders", detail: "24h & 2h queue active" },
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
      <aside className="flex flex-col justify-between bg-teal px-6 py-8 text-on-teal lg:col-span-5 lg:px-12 lg:py-12">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 rounded-[3px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-teal"
          >
            <Logo size={26} />
            <span className="font-display text-xl tracking-tight text-on-teal">
              Slotwise
            </span>
          </Link>

          <p className="mt-10 font-mono-num text-[11px] uppercase tracking-[0.16em] text-on-teal/75">
            New shop ledger
          </p>
          <h2 className="font-display mt-2 text-3xl leading-[1.1] text-on-teal">
            Put your real calendar online with deposit rules built in.
          </h2>
          <p className="mt-4 max-w-[60ch] text-sm leading-relaxed text-on-teal/80">
            Your booking page, staff diary columns, and deposit rules are ready as soon
            as you create your account.
          </p>

          <div className="mt-8 overflow-hidden rounded-[6px] border border-on-teal/20 bg-teal-mid/55">
            <div className="border-b border-on-teal/15 px-4 py-2 font-mono-num text-[10px] uppercase tracking-wider text-on-teal/75">
              Included in your shop diary
            </div>
            <ul className="divide-y divide-on-teal/15">
              {SETUP_RULER.map((item, idx) => (
                <li key={item.step} className="flex items-stretch text-xs">
                  <span className="relative w-16 shrink-0 border-r border-on-teal/15 px-3 py-2.5 font-mono-num text-[11px] text-on-teal/80">
                    <span
                      className={`absolute -right-[1px] top-3.5 h-[1px] w-1.5 ${
                        idx === 1 ? "bg-accent" : "bg-on-teal/50"
                      }`}
                      aria-hidden="true"
                    />
                    {item.step}
                  </span>
                  <div className="flex flex-1 items-center justify-between gap-2 px-3 py-2.5">
                    <span className="font-medium text-on-teal">
                      {item.label}
                    </span>
                    <span className="font-mono-num text-[11px] text-on-teal/75">
                      {item.detail}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <p className="mt-8 font-mono-num text-xs text-on-teal/70">
          Deposits hold appointments and reduce last-minute empty chairs.
        </p>
      </aside>

      <main className="flex items-center justify-center px-4 py-12 sm:px-8 lg:col-span-7">
        <div className="w-full max-w-md rounded-[6px] border border-line bg-surface p-6 sm:p-8">
          <p className="font-mono-num text-[11px] uppercase tracking-[0.14em] text-ink-2">
            Shop setup
          </p>
          <h1 className="font-display mt-1.5 text-3xl tracking-tight text-ink">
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
                className="mt-1.5 w-full rounded-[3px] border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-ink focus:outline-2 focus:outline-offset-0 focus:outline-accent"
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
                className="mt-1.5 w-full rounded-[3px] border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-ink focus:outline-2 focus:outline-offset-0 focus:outline-accent"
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
                  className="mt-1.5 w-full rounded-[3px] border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-ink focus:outline-2 focus:outline-offset-0 focus:outline-accent"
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
                  className="mt-1.5 w-full rounded-[3px] border border-line bg-surface px-3 py-2 font-mono-num text-xs text-ink focus:border-ink focus:outline-2 focus:outline-offset-0 focus:outline-accent"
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
                className="mt-1.5 w-full rounded-[3px] border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-ink focus:outline-2 focus:outline-offset-0 focus:outline-accent"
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
                className="mt-1.5 w-full rounded-[3px] border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-ink focus:outline-2 focus:outline-offset-0 focus:outline-accent"
              />
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-[3px] border border-danger/35 bg-danger/10 px-3 py-2 text-sm text-danger"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-[3px] bg-accent px-4 py-2.5 text-sm font-semibold text-surface transition hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-60"
            >
              {submitting ? "Creating shop..." : "Create shop account"}
            </button>
          </form>

          <p className="mt-6 border-t border-line pt-4 text-center text-sm text-ink-2">
            Already have a shop?{" "}
            <Link
              href="/login"
              className="font-semibold text-ink underline hover:text-accent"
            >
              Sign in
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
