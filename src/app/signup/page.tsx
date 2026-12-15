"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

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
    <div className="min-h-screen bg-[#faf6ef] px-6 py-12 text-[#1c1917]">
      <div className="mx-auto max-w-md">
        <Link href="/" className="inline-flex items-center gap-2 text-sm font-medium">
          <span className="h-2.5 w-2.5 rounded-sm bg-[#a84225]" aria-hidden="true" />
          <span className="font-display text-lg font-semibold">Slotwise</span>
        </Link>

        <div className="mt-8 rounded-lg border border-[#ddd5c7] bg-[#fffdf9] p-7">
          <h1 className="font-display text-2xl font-semibold">Create your shop account</h1>
          <p className="mt-1.5 text-sm text-[#57534e]">
            You&apos;ll get a public booking page and owner calendar right away.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-sm font-medium" htmlFor="ownerName">
                Your name
              </label>
              <input
                id="ownerName"
                required
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="Elena Vasquez"
                className="mt-1.5 w-full rounded-md border border-[#ddd5c7] bg-[#fffdf9] px-3 py-2 text-sm focus:border-[#1c1917] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium" htmlFor="businessName">
                Business name
              </label>
              <input
                id="businessName"
                required
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="Hawthorne Watch &amp; Clock Repair"
                className="mt-1.5 w-full rounded-md border border-[#ddd5c7] bg-[#fffdf9] px-3 py-2 text-sm focus:border-[#1c1917] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium" htmlFor="category">
                  Shop type
                </label>
                <select
                  id="category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="mt-1.5 w-full rounded-md border border-[#ddd5c7] bg-[#fffdf9] px-3 py-2 text-sm focus:border-[#1c1917] focus:outline-none"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium" htmlFor="timezone">
                  Timezone
                </label>
                <select
                  id="timezone"
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  className="mt-1.5 w-full rounded-md border border-[#ddd5c7] bg-[#fffdf9] px-3 py-2 text-sm focus:border-[#1c1917] focus:outline-none"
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
              <label className="block text-sm font-medium" htmlFor="email">
                Owner email
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="elena@hawthorneclock.co.uk"
                className="mt-1.5 w-full rounded-md border border-[#ddd5c7] bg-[#fffdf9] px-3 py-2 text-sm focus:border-[#1c1917] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium" htmlFor="password">
                Password (8+ characters)
              </label>
              <input
                id="password"
                type="password"
                minLength={8}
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
              {submitting ? "Creating shop..." : "Create shop account"}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-[#57534e]">
            Already have a shop?{" "}
            <Link href="/login" className="font-medium text-[#1c1917] underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
