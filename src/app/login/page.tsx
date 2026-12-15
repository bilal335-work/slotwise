"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DemoLoginButton } from "@/components/DemoLoginButton";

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
    <div className="min-h-screen bg-[#faf6ef] px-6 py-12 text-[#1c1917]">
      <div className="mx-auto max-w-md">
        <Link href="/" className="inline-flex items-center gap-2 text-sm font-medium">
          <span className="h-2.5 w-2.5 rounded-sm bg-[#a84225]" aria-hidden="true" />
          <span className="font-display text-lg font-semibold">Slotwise</span>
        </Link>

        <div className="mt-8 rounded-lg border border-[#ddd5c7] bg-[#fffdf9] p-7">
          <h1 className="font-display text-2xl font-semibold">Owner sign in</h1>
          <p className="mt-1.5 text-sm text-[#57534e]">
            Manage today&apos;s schedule, staff hours, services, and deposits.
          </p>

          <div className="mt-5 rounded-md border border-[#ddd5c7] bg-[#f2ece1] p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#a84225]">
              Fictional Demo Account
            </p>
            <p className="mt-1 text-xs text-[#57534e]">
              Jump straight into Bramwell Barber Shop with sample bookings and staff.
            </p>
            <div className="mt-3">
              <DemoLoginButton
                label="One-click demo login"
                className="w-full rounded-md bg-[#a84225] px-4 py-2 text-sm font-semibold text-[#fffdf9] transition hover:bg-[#8c351d] disabled:opacity-60"
              />
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-sm font-medium" htmlFor="email">
                Email
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@yourshop.com"
                className="mt-1.5 w-full rounded-md border border-[#ddd5c7] bg-[#fffdf9] px-3 py-2 text-sm focus:border-[#1c1917] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium" htmlFor="password">
                Password
              </label>
              <input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-[#ddd5c7] bg-[#fffdf9] px-3 py-2 text-sm focus:border-[#1c1917] focus:outline-none"
              />
            </div>

            {error && (
              <p className="rounded border border-[#a84225]/30 bg-[#a84225]/10 px-3 py-2 text-sm text-[#a84225]">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-md bg-[#1c1917] px-4 py-2.5 text-sm font-semibold text-[#faf6ef] transition hover:bg-[#332e2a] disabled:opacity-60"
            >
              {submitting ? "Signing in..." : "Sign in"}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-[#57534e]">
            Need a new shop account?{" "}
            <Link href="/signup" className="font-medium text-[#1c1917] underline">
              Create one here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
