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
      ? "rounded-[3px] border border-on-teal/35 bg-teal-mid px-4 py-2 text-xs font-semibold text-on-teal transition hover:bg-surface hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-teal disabled:opacity-50"
      : "rounded-[3px] border border-ink bg-surface px-4 py-2 text-xs font-medium text-ink transition hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-50";

  const resultClass =
    variant === "dark"
      ? "font-mono-num text-xs text-on-teal/90"
      : "font-mono-num text-xs text-ink-2";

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
      {result && (
        <span role="status" className={resultClass}>
          {result}
        </span>
      )}
    </div>
  );
}
