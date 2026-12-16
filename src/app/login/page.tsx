"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DemoLoginButton } from "@/components/DemoLoginButton";
import { Logo } from "@/components/Logo";

const SAMPLE_DAY = [
  { hour: "09:00", entry: "Classic Haircut", note: "$15 deposit held" },
  { hour: "10:00", entry: "Skin Fade & Beard", note: "$20 deposit held" },
  { hour: "11:00", entry: "Open chair", note: "10m buffer checked" },
  { hour: "12:00", entry: "Lunch break", note: "Not bookable" },
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not sign in.");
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
            For shop owners
          </p>
          <h2 className="mt-2 text-3xl font-semibold leading-[1.15] tracking-tight">
            See the day, the deposits and the reminders in one place.
          </h2>
          <p className="mt-4 max-w-[60ch] text-sm leading-relaxed text-ink-2">
            Check today&apos;s bookings, see which deposits are held, mark visits
            completed or no-show, and keep staff hours up to date.
          </p>

          <div className="mt-8 overflow-hidden rounded-lg bg-surface">
            <div className="border-b border-line px-4 py-2 text-[13px] text-ink-2">
              A sample morning from the fictional demo shop
            </div>
            <ul className="divide-y divide-line">
              {SAMPLE_DAY.map((row, idx) => (
                <li key={row.hour} className="flex items-stretch text-xs">
                  <span className="w-16 shrink-0 border-r border-line px-3 py-2.5 font-mono-num text-[13px] text-ink-2">
                    {row.hour}
                  </span>
                  <div className="flex flex-1 items-center justify-between gap-2 px-3 py-2.5">
                    <span className="font-medium">{row.entry}</span>
                    <span className="font-mono-num text-[13px] text-ink-2">
                      {row.note}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <p className="mt-8 text-sm text-ink-2">
          Deposits hold the appointment until the cancellation cutoff passes.
        </p>
      </aside>

      <main className="flex items-center justify-center px-4 py-12 sm:px-8 lg:col-span-7">
        <div className="w-full max-w-md rounded-lg bg-surface p-6 sm:p-8">
          <p className="text-[13px] text-ink-2">
            Shop owner
          </p>
          <h1 className="mt-1.5 text-2xl font-semibold tracking-tight">
            Owner sign in
          </h1>
          <p className="mt-2 text-sm text-ink-2">
            Manage today&apos;s schedule, staff hours, services, and deposits.
          </p>

          <div className="mt-6 rounded-lg border border-line bg-surface-2 p-4">
            <p className="text-[13px] font-medium text-ink">
              Fictional demo account
            </p>
            <p className="mt-1 text-xs leading-relaxed text-ink-2">
              Jump straight into Bramwell Barber Shop with sample bookings and staff.
            </p>
            <div className="mt-3">
              <DemoLoginButton
                label="Sign in to the demo shop"
                className="w-full rounded-lg border border-line bg-surface px-4 py-2 text-sm font-semibold text-ink transition hover:bg-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-60"
              />
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-ink" htmlFor="email">
                Email
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@yourshop.com"
                className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-teal focus:outline-2 focus:outline-offset-0 focus:outline-accent"
              />
            </div>

            <div>
              <label
                className="block text-sm font-medium text-ink"
                htmlFor="password"
              >
                Password
              </label>
              <input
                id="password"
                type="password"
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
              {submitting ? "Signing in..." : "Sign in"}
            </button>
          </form>

          <p className="mt-6 border-t border-line pt-4 text-center text-sm text-ink-2">
            Need a new shop account?{" "}
            <Link
              href="/signup"
              className="font-semibold text-ink underline hover:underline hover:underline-offset-4"
            >
              Create one here
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
