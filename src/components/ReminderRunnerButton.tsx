"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function ReminderRunnerButton({
  variant = "light",
}: {
  variant?: "light" | "dark";
}) {
  const router = useRouter();
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  async function handleRun() {
    setRunning(true);
    setResult(null);
    try {
      const res = await fetch("/api/dashboard/reminders/run", { method: "POST" });
      const data = await res.json();
      if (res.ok) {
        setResult(`Processed ${data.processed} due reminder(s).`);
        router.refresh();
      } else {
        setResult(data.error ?? "Failed to run reminders.");
      }
    } catch {
      setResult("Network error running reminder worker.");
    } finally {
      setRunning(false);
    }
  }

  const buttonClass =
    variant === "dark"
      ? "rounded-sm border border-[#fbf9f6] bg-[#fbf9f6] px-3.5 py-1.5 text-xs font-semibold text-[#241419] transition hover:bg-[#f4efe8] disabled:opacity-50"
      : "rounded-sm border border-[#241419] bg-[#ffffff] px-3.5 py-1.5 text-xs font-medium text-[#241419] transition hover:bg-[#f4efe8] disabled:opacity-50";

  const resultClass =
    variant === "dark" ? "text-xs text-[#f4efe8]" : "text-xs text-[#6f5f63]";

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={handleRun}
        disabled={running}
        className={buttonClass}
      >
        {running ? "Running..." : "Run due reminders (Demo stub)"}
      </button>
      {result && <span className={resultClass}>{result}</span>}
    </div>
  );
}
