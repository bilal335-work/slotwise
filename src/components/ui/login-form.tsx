"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, Lock, Mail, Store, User } from "lucide-react";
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

export default function LoginForm({
  initialMode = "login",
}: {
  initialMode?: "login" | "signup";
}) {
  const [mode, setMode] = useState<"login" | "signup">(initialMode);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  const [ownerName, setOwnerName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [category, setCategory] = useState("Barber Shop");
  const [timezone, setTimezone] = useState("America/Los_Angeles");

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const prefill = params.get("email");
    if (prefill) setEmail(prefill);
  }, []);

  function switchMode(next: "login" | "signup") {
    if (next === mode) return;
    setError(null);
    setMode(next);
    window.history.replaceState(null, "", next === "login" ? "/login" : "/signup");
  }

  async function handleDemoLogin() {
    setError(null);
    setDemoLoading(true);
    try {
      const res = await fetch("/api/auth/demo-login", {
        method: "POST",
        credentials: "same-origin",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not sign into workspace.");
        setDemoLoading(false);
        return;
      }
      window.location.assign("/dashboard");
    } catch {
      setError("Network error while signing into demo workspace.");
      setDemoLoading(false);
    }
  }

  async function handleLoginSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, remember: rememberMe }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not sign in.");
        setSubmitting(false);
        return;
      }
      window.location.assign("/dashboard");
    } catch {
      setError("Network error. Please try again.");
      setSubmitting(false);
    }
  }

  async function handleSignupSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        credentials: "same-origin",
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
      window.location.assign("/dashboard");
    } catch {
      setError("Network error. Please try again.");
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen w-full bg-white text-gray-900 md:h-screen md:overflow-hidden">
      {/* Left Full-Height Artwork Panel (exact @prebuiltui/login-form split) */}
      <div className="relative hidden h-full w-1/2 overflow-hidden bg-gray-950 md:block">
        <img
          src="/images/auth-side.png"
          alt="Slotwise chromatic sculpture artwork"
          className="absolute inset-0 h-full w-full object-cover"
        />

        {/* Subtle top-left brand pill */}
        <Link
          href="/"
          className="absolute left-6 top-6 inline-flex items-center gap-2.5 rounded-full bg-white/92 px-4 py-2 text-sm font-semibold text-gray-900 shadow-sm backdrop-blur-md transition-all duration-300 ease-out hover:bg-white"
        >
          <Logo size={22} />
          <span>Slotwise</span>
        </Link>
      </div>

      {/* Right Pure-White Centered Form Column */}
      <main className="flex w-full flex-col items-center justify-center overflow-y-auto bg-white px-6 py-8 md:h-full md:w-1/2">
        <div className="mb-8 flex w-full max-w-96 items-center justify-between md:hidden">
          <Link href="/" className="inline-flex items-center gap-2 text-base font-semibold">
            <Logo size={24} />
            <span>Slotwise</span>
          </Link>
          <Link
            href="/b/bramwell-barber"
            className="text-xs font-medium text-indigo-500 hover:underline"
          >
            Booking page &rarr;
          </Link>
        </div>

        <div key={mode} className="console-dissolve w-full max-w-96">
          <div className="flex flex-col items-center text-center">
            <h1 className="text-4xl font-medium tracking-tight text-gray-900">
              {mode === "login" ? "Sign in" : "Create account"}
            </h1>
            <p className="mt-3 text-sm text-gray-500/90">
              {mode === "login"
                ? "Welcome back! Please sign in to continue"
                : "Create your shop account to publish your booking page"}
            </p>
          </div>

          {/* Quick workspace access */}
          <button
            type="button"
            onClick={handleDemoLogin}
            disabled={demoLoading || submitting}
            className="mt-7 flex h-12 w-full items-center justify-center gap-2.5 rounded-full bg-gray-500/10 text-sm font-medium text-gray-800 transition-all duration-300 ease-out hover:bg-gray-500/15 disabled:opacity-60"
          >
            <Logo size={20} />
            <span>
              {demoLoading ? "Signing in..." : "Try Bramwell Barber workspace"}
            </span>
          </button>

          <div className="my-5 flex w-full items-center gap-4">
            <div className="h-px w-full bg-gray-300/90" />
            <p className="whitespace-nowrap text-sm text-gray-500/90">
              {mode === "login" ? "or sign in with email" : "or sign up with email"}
            </p>
            <div className="h-px w-full bg-gray-300/90" />
          </div>

          {mode === "login" ? (
            <form onSubmit={handleLoginSubmit} className="flex w-full flex-col items-center">
              <div className="auth-pill-field flex h-12 w-full items-center gap-2.5 overflow-hidden rounded-full border border-gray-300/70 bg-transparent pl-5 pr-4 transition-all duration-300 ease-out focus-within:border-[#3454d1]">
                <Mail className="h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />
                <label htmlFor="auth-email" className="sr-only">
                  Email
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email id"
                  className="h-full w-full border-0 bg-transparent text-sm text-gray-800 placeholder-gray-500/80 outline-none"
                />
              </div>

              <div className="auth-pill-field mt-5 flex h-12 w-full items-center gap-2.5 overflow-hidden rounded-full border border-gray-300/70 bg-transparent pl-5 pr-3 transition-all duration-300 ease-out focus-within:border-[#3454d1]">
                <Lock className="h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />
                <label htmlFor="auth-password" className="sr-only">
                  Password
                </label>
                <input
                  id="auth-password"
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  className="h-full w-full border-0 bg-transparent text-sm text-gray-800 placeholder-gray-500/80 outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="rounded-full p-1.5 text-gray-500 transition-all duration-300 ease-out hover:bg-gray-100 hover:text-gray-800"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>

              <div className="mt-6 flex w-full items-center justify-between text-gray-500/90">
                <button
                  type="button"
                  role="switch"
                  aria-checked={rememberMe}
                  onClick={() => setRememberMe((v) => !v)}
                  className="inline-flex items-center gap-2.5 text-sm text-gray-600"
                >
                  <span
                    className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-all duration-300 ease-out ${
                      rememberMe ? "bg-indigo-500" : "bg-gray-300"
                    }`}
                  >
                    <span
                      className={`block h-3.5 w-3.5 rounded-full bg-white shadow-sm transition-transform duration-300 ease-out ${
                        rememberMe ? "translate-x-[18px]" : "translate-x-[3px]"
                      }`}
                    />
                  </span>
                  Remember me
                </button>

                <Link
                  href="/b/bramwell-barber"
                  className="text-sm underline underline-offset-2 transition-all duration-300 ease-out hover:text-gray-900"
                >
                  Booking page
                </Link>
              </div>

              {error && (
                <p
                  role="alert"
                  className="mt-4 w-full rounded-2xl border border-red-200 bg-red-50 px-4 py-2.5 text-center text-xs font-medium text-red-600"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting || demoLoading}
                className="mt-7 h-11 w-full rounded-full bg-indigo-500 text-sm font-medium text-white transition-all duration-300 ease-out hover:bg-indigo-600 disabled:opacity-60"
              >
                {submitting ? "Signing in..." : "Login"}
              </button>

              <p className="mt-5 text-sm text-gray-500/90">
                Don&apos;t have an account?{" "}
                <button
                  type="button"
                  onClick={() => switchMode("signup")}
                  className="font-medium text-indigo-500 hover:underline"
                >
                  Sign up
                </button>
              </p>
            </form>
          ) : (
            <form onSubmit={handleSignupSubmit} className="flex w-full flex-col items-center">
              <div className="auth-pill-field flex h-12 w-full items-center gap-2.5 overflow-hidden rounded-full border border-gray-300/70 bg-transparent pl-5 pr-4 transition-all duration-300 ease-out focus-within:border-[#3454d1]">
                <User className="h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />
                <label htmlFor="signup-owner" className="sr-only">
                  Your name
                </label>
                <input
                  id="signup-owner"
                  required
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  placeholder="Your name (e.g. Elena Vasquez)"
                  className="h-full w-full border-0 bg-transparent text-sm text-gray-800 placeholder-gray-500/80 outline-none"
                />
              </div>

              <div className="auth-pill-field mt-3.5 flex h-12 w-full items-center gap-2.5 overflow-hidden rounded-full border border-gray-300/70 bg-transparent pl-5 pr-4 transition-all duration-300 ease-out focus-within:border-[#3454d1]">
                <Store className="h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />
                <label htmlFor="signup-business" className="sr-only">
                  Shop name
                </label>
                <input
                  id="signup-business"
                  required
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="Shop name (e.g. Hawthorne Barber)"
                  className="h-full w-full border-0 bg-transparent text-sm text-gray-800 placeholder-gray-500/80 outline-none"
                />
              </div>

              <div className="mt-3.5 grid w-full grid-cols-[0.85fr_1.15fr] gap-2.5">
                <div className="auth-pill-field flex h-11 items-center overflow-hidden rounded-full border border-gray-300/70 bg-transparent px-3.5 transition-all duration-300 ease-out focus-within:border-[#3454d1]">
                  <label htmlFor="signup-category" className="sr-only">
                    Shop type
                  </label>
                  <select
                    id="signup-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="h-full w-full border-0 bg-transparent text-xs text-gray-800 outline-none"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="auth-pill-field flex h-11 items-center overflow-hidden rounded-full border border-gray-300/70 bg-transparent px-3 transition-all duration-300 ease-out focus-within:border-[#3454d1]">
                  <label htmlFor="signup-timezone" className="sr-only">
                    Timezone
                  </label>
                  <select
                    id="signup-timezone"
                    value={timezone}
                    onChange={(e) => setTimezone(e.target.value)}
                    className="h-full w-full border-0 bg-transparent text-xs text-gray-800 outline-none"
                  >
                    {TIMEZONES.map((tz) => (
                      <option key={tz} value={tz}>
                        {tz}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="auth-pill-field mt-3.5 flex h-12 w-full items-center gap-2.5 overflow-hidden rounded-full border border-gray-300/70 bg-transparent pl-5 pr-4 transition-all duration-300 ease-out focus-within:border-[#3454d1]">
                <Mail className="h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />
                <label htmlFor="signup-email" className="sr-only">
                  Owner email
                </label>
                <input
                  id="signup-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Owner email"
                  className="h-full w-full border-0 bg-transparent text-sm text-gray-800 placeholder-gray-500/80 outline-none"
                />
              </div>

              <div className="auth-pill-field mt-3.5 flex h-12 w-full items-center gap-2.5 overflow-hidden rounded-full border border-gray-300/70 bg-transparent pl-5 pr-3 transition-all duration-300 ease-out focus-within:border-[#3454d1]">
                <Lock className="h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />
                <label htmlFor="signup-password" className="sr-only">
                  Password
                </label>
                <input
                  id="signup-password"
                  type={showPassword ? "text" : "password"}
                  minLength={8}
                  required
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password (8+ characters)"
                  className="h-full w-full border-0 bg-transparent text-sm text-gray-800 placeholder-gray-500/80 outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="rounded-full p-1.5 text-gray-500 transition-all duration-300 ease-out hover:bg-gray-100 hover:text-gray-800"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>

              {error && (
                <p
                  role="alert"
                  className="mt-4 w-full rounded-2xl border border-red-200 bg-red-50 px-4 py-2.5 text-center text-xs font-medium text-red-600"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting || demoLoading}
                className="mt-6 h-11 w-full rounded-full bg-indigo-500 text-sm font-medium text-white transition-all duration-300 ease-out hover:bg-indigo-600 disabled:opacity-60"
              >
                {submitting ? "Creating shop..." : "Create account"}
              </button>

              <p className="mt-5 text-sm text-gray-500/90">
                Already have an account?{" "}
                <button
                  type="button"
                  onClick={() => switchMode("login")}
                  className="font-medium text-indigo-500 hover:underline"
                >
                  Sign in
                </button>
              </p>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
