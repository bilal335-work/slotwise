"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DemoLoginButton } from "@/components/DemoLoginButton";
import { Logo } from "@/components/Logo";

const DIARY_PREVIEW_HOURS = [
  { hour: "09:00", entry: "Classic Haircut", note: "$15 deposit held" },
  { hour: "10:00", entry: "Skin Fade & Beard", note: "$20 deposit held" },
  { hour: "11:00", entry: "Open chair", note: "10m buffer checked" },
  { hour: "12:00", entry: "Lunch break", note: "Blocked on diary" },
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
            Shop owner diary
          </p>
          <h2 className="font-display mt-2 text-3xl leading-[1.1] text-on-teal">
            Every chair held by a deposit, tracked on one time ruler.
          </h2>
          <p className="mt-4 max-w-[60ch] text-sm leading-relaxed text-on-teal/80">
            Review today&apos;s staff columns, verify held deposits, mark completed
            visits or no-shows, and keep hours up to date.
          </p>

          <div className="mt-8 overflow-hidden rounded-[6px] border border-on-teal/20 bg-teal-mid/55">
            <div className="border-b border-on-teal/15 px-4 py-2 font-mono-num text-[10px] uppercase tracking-wider text-on-teal/75">
              Sample diary strip (Fictional demo)
            </div>
            <ul className="divide-y divide-on-teal/15">
              {DIARY_PREVIEW_HOURS.map((row, idx) => (
                <li key={row.hour} className="flex items-stretch text-xs">
                  <span className="relative w-16 shrink-0 border-r border-on-teal/15 px-3 py-2.5 font-mono-num text-[11px] text-on-teal/80">
                    <span
                      className={`absolute -right-[1px] top-3.5 h-[1px] w-1.5 ${
                        idx === 0 ? "bg-accent" : "bg-on-teal/50"
                      }`}
                      aria-hidden="true"
                    />
                    {row.hour}
                  </span>
                  <div className="flex flex-1 items-center justify-between gap-2 px-3 py-2.5">
                    <span className="font-medium text-on-teal">{row.entry}</span>
                    <span className="font-mono-num text-[11px] text-on-teal/75">
                      {row.note}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <p className="mt-8 font-mono-num text-xs text-on-teal/70">
          Deposits hold the chair until the cancellation cutoff passes.
        </p>
      </aside>

      <main className="flex items-center justify-center px-4 py-12 sm:px-8 lg:col-span-7">
        <div className="w-full max-w-md rounded-[6px] border border-line bg-surface p-6 sm:p-8">
          <p className="font-mono-num text-[11px] uppercase tracking-[0.14em] text-ink-2">
            Owner access
          </p>
          <h1 className="font-display mt-1.5 text-3xl tracking-tight text-ink">
            Owner sign in
          </h1>
          <p className="mt-2 text-sm text-ink-2">
            Manage today&apos;s schedule, staff hours, services, and deposits.
          </p>

          <div className="mt-6 rounded-[6px] border border-line bg-surface-2 p-4">
            <p className="font-mono-num text-[11px] font-medium uppercase tracking-[0.14em] text-ink">
              Fictional Demo Account
            </p>
            <p className="mt-1 text-xs leading-relaxed text-ink-2">
              Jump straight into Bramwell Barber Shop with sample bookings and staff.
            </p>
            <div className="mt-3">
              <DemoLoginButton
                label="One-click demo login"
                className="w-full rounded-[3px] border border-ink bg-surface px-4 py-2 text-sm font-semibold text-ink transition hover:bg-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-60"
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
                className="mt-1.5 w-full rounded-[3px] border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-ink focus:outline-2 focus:outline-offset-0 focus:outline-accent"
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
              {submitting ? "Signing in..." : "Sign in"}
            </button>
          </form>

          <p className="mt-6 border-t border-line pt-4 text-center text-sm text-ink-2">
            Need a new shop account?{" "}
            <Link
              href="/signup"
              className="font-semibold text-ink underline hover:text-accent"
            >
              Create one here
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
