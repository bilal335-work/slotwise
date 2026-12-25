"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Play } from "lucide-react";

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
    <div className="flex flex-wrap items-center gap-2.5">
      <button
        type="button"
        onClick={handleRun}
        disabled={running}
        className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#3a1b2d] px-4 text-[12.5px] font-medium text-white transition-all duration-300 ease-out hover:bg-[#4e253d] disabled:opacity-50"
      >
        <Play className="h-3.5 w-3.5" aria-hidden="true" />
        {running ? "Running..." : "Run due reminders"}
      </button>
      {result && (
        <span
          role="status"
          className="rounded-full bg-[#f5f3f7] px-3 py-1 text-[12px] font-medium text-[#5c5969]"
        >
          {result}
        </span>
      )}
    </div>
  );
}
