"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function ReminderRunnerButton() {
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
    "rounded-lg border border-line bg-surface px-4 py-2 text-sm font-medium text-ink transition hover:bg-surface-2 disabled:opacity-50";

  const resultClass = "text-[13px] text-ink-2";

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={handleRun}
        disabled={running}
        className={buttonClass}
      >
        {running ? "Running..." : "Run due reminders"}
      </button>
      {result && (
        <span role="status" className={resultClass}>
          {result}
        </span>
      )}
    </div>
  );
}
