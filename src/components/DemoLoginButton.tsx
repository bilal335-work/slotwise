"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function DemoLoginButton({
  label = "Try demo owner dashboard",
  className = "",
}: {
  label?: string;
  className?: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDemoLogin() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/demo-login", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not sign into demo account.");
        setLoading(false);
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error while signing into demo.");
      setLoading(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={handleDemoLogin}
        disabled={loading}
        className={
          className ||
          "inline-flex items-center justify-center rounded-md border border-[#1c1917] bg-[#fffdf9] px-4 py-2.5 text-sm font-medium text-[#1c1917] transition hover:bg-[#f2ece1] disabled:opacity-60"
        }
      >
        {loading ? "Signing in..." : label}
      </button>
      {error && <p className="mt-2 text-xs text-[#a84225]">{error}</p>}
    </div>
  );
}
