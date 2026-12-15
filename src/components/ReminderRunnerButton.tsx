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

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={handleRun}
        disabled={running}
        className="rounded-md border border-[#1c1917] bg-[#fffdf9] px-3 py-1.5 text-xs font-medium text-[#1c1917] transition hover:bg-[#f2ece1] disabled:opacity-50"
      >
        {running ? "Running..." : "Run due reminders (Demo stub)"}
      </button>
      {result && <span className="text-xs text-[#57534e]">{result}</span>}
    </div>
  );
}
