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
            Create your shop account
          </h1>
          <p className="mt-1.5 text-sm text-[#6f5f63]">
            You&apos;ll get a public booking page and owner calendar right away.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                className="block text-sm font-medium text-[#241419]"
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
                className="mt-1.5 w-full rounded-sm border border-[#e2d7cf] bg-[#ffffff] px-3 py-2 text-sm text-[#241419] focus:border-[#5c1a24] focus:outline-none"
              />
            </div>

            <div>
              <label
                className="block text-sm font-medium text-[#241419]"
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
                className="mt-1.5 w-full rounded-sm border border-[#e2d7cf] bg-[#ffffff] px-3 py-2 text-sm text-[#241419] focus:border-[#5c1a24] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  className="block text-sm font-medium text-[#241419]"
                  htmlFor="category"
                >
                  Shop type
                </label>
                <select
                  id="category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="mt-1.5 w-full rounded-sm border border-[#e2d7cf] bg-[#ffffff] px-3 py-2 text-sm text-[#241419] focus:border-[#5c1a24] focus:outline-none"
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
                  className="block text-sm font-medium text-[#241419]"
                  htmlFor="timezone"
                >
                  Timezone
                </label>
                <select
                  id="timezone"
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  className="mt-1.5 w-full rounded-sm border border-[#e2d7cf] bg-[#ffffff] px-3 py-2 text-sm text-[#241419] focus:border-[#5c1a24] focus:outline-none"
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
              <label className="block text-sm font-medium text-[#241419]" htmlFor="email">
                Owner email
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="elena@hawthorneclock.co.uk"
                className="mt-1.5 w-full rounded-sm border border-[#e2d7cf] bg-[#ffffff] px-3 py-2 text-sm text-[#241419] focus:border-[#5c1a24] focus:outline-none"
              />
            </div>

            <div>
              <label
                className="block text-sm font-medium text-[#241419]"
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
              {submitting ? "Creating shop..." : "Create shop account"}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-[#6f5f63]">
            Already have a shop?{" "}
            <Link href="/login" className="font-medium text-[#5c1a24] underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
