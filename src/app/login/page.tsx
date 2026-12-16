"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DemoLoginButton } from "@/components/DemoLoginButton";
import { Logo } from "@/components/Logo";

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
    <div className="min-h-screen bg-[#fbf9f6] px-4 py-12 text-[#241419] sm:px-6">
      <div className="mx-auto max-w-md">
        <Link href="/" className="inline-flex items-center gap-2.5 text-sm font-medium">
          <Logo size={24} />
          <span className="font-display text-lg font-extrabold tracking-tight text-[#241419]">
            Slotwise
          </span>
        </Link>

        <div className="mt-8 rounded-sm border border-[#e2d7cf] border-t-2 border-t-[#5c1a24] bg-[#ffffff] p-7">
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#241419]">
            Owner sign in
          </h1>
          <p className="mt-1.5 text-sm text-[#6f5f63]">
            Manage today&apos;s schedule, staff hours, services, and deposits.
          </p>

          <div className="mt-5 rounded-sm border border-[#e2d7cf] bg-[#f4efe8] p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5c1a24]">
              Fictional Demo Account
            </p>
            <p className="mt-1 text-xs text-[#6f5f63]">
              Jump straight into Bramwell Barber Shop with sample bookings and staff.
            </p>
            <div className="mt-3">
              <DemoLoginButton
                label="One-click demo login"
                className="w-full rounded-sm border border-[#241419] bg-[#ffffff] px-4 py-2 text-sm font-semibold text-[#241419] transition hover:bg-[#fbf9f6] disabled:opacity-60"
              />
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-[#241419]" htmlFor="email">
                Email
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@yourshop.com"
                className="mt-1.5 w-full rounded-sm border border-[#e2d7cf] bg-[#ffffff] px-3 py-2 text-sm text-[#241419] focus:border-[#5c1a24] focus:outline-none"
              />
            </div>

            <div>
              <label
                className="block text-sm font-medium text-[#241419]"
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
                className="mt-1.5 w-full rounded-sm border border-[#e2d7cf] bg-[#ffffff] px-3 py-2 text-sm text-[#241419] focus:border-[#5c1a24] focus:outline-none"
              />
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-[2px] border border-[#5c1a24]/30 bg-[#5c1a24]/10 px-3 py-2 text-sm text-[#5c1a24]"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-sm bg-[#5c1a24] px-4 py-2.5 text-sm font-semibold text-[#fbf9f6] transition hover:bg-[#47131c] disabled:opacity-60"
            >
              {submitting ? "Signing in..." : "Sign in"}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-[#6f5f63]">
            Need a new shop account?{" "}
            <Link href="/signup" className="font-medium text-[#5c1a24] underline">
              Create one here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
