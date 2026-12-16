"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface HoldToConfirmButtonProps {
  label: string;
  busyLabel?: string;
  busy?: boolean;
  disabled?: boolean;
  onConfirm: () => void;
  holdDurationMs?: number;
  hint?: string;
  hintPosition?: "below" | "inline";
  className?: string;
}

export function HoldToConfirmButton({
  label,
  busyLabel,
  busy = false,
  disabled = false,
  onConfirm,
  holdDurationMs = 900,
  hint = "Hold to confirm",
  hintPosition = "below",
  className = "rounded-sm px-4 py-2 font-semibold",
}: HoldToConfirmButtonProps) {
  const [holding, setHolding] = useState(false);
  const [armed, setArmed] = useState(false);

  const holdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const armTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pointerCleanupTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pointerSessionRef = useRef(false);
  const ignoreKeyClickRef = useRef(false);

  const isDisabled = disabled || busy;

  const clearHoldTimer = useCallback(() => {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  }, []);

  const clearArmTimer = useCallback(() => {
    if (armTimerRef.current) {
      clearTimeout(armTimerRef.current);
      armTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (isDisabled) {
      clearHoldTimer();
      clearArmTimer();
      setHolding(false);
      setArmed(false);
    }
  }, [isDisabled, clearHoldTimer, clearArmTimer]);

  useEffect(() => {
    return () => {
      clearHoldTimer();
      clearArmTimer();
      if (pointerCleanupTimerRef.current) {
        clearTimeout(pointerCleanupTimerRef.current);
      }
    };
  }, [clearHoldTimer, clearArmTimer]);

  function handlePointerDown(e: React.PointerEvent<HTMLButtonElement>) {
    if (isDisabled) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;

    clearArmTimer();
    setArmed(false);
    if (pointerCleanupTimerRef.current) {
      clearTimeout(pointerCleanupTimerRef.current);
      pointerCleanupTimerRef.current = null;
    }

    // Track pointer lifecycle so quick clicks or completed holds do not trigger onClick.
    pointerSessionRef.current = true;
    setHolding(true);
    clearHoldTimer();
    holdTimerRef.current = setTimeout(() => {
      holdTimerRef.current = null;
      setHolding(false);
      onConfirm();
    }, holdDurationMs);
  }

  function handlePointerUp() {
    clearHoldTimer();
    setHolding(false);
    pointerCleanupTimerRef.current = setTimeout(() => {
      pointerSessionRef.current = false;
      pointerCleanupTimerRef.current = null;
    }, 0);
  }

  function handlePointerAbort() {
    clearHoldTimer();
    setHolding(false);
    pointerSessionRef.current = false;
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLButtonElement>) {
    if (isDisabled) return;
    if (e.key === "Enter" || e.key === " ") {
      if (e.key === " ") e.preventDefault();
      pointerSessionRef.current = false;
      if (e.repeat) {
        e.preventDefault();
        ignoreKeyClickRef.current = true;
        return;
      }
      ignoreKeyClickRef.current = false;
    } else if (e.key === "Escape" && armed) {
      clearArmTimer();
      setArmed(false);
    }
  }

  function handleClick(e: React.MouseEvent<HTMLButtonElement>) {
    if (isDisabled) return;

    if (pointerSessionRef.current) {
      pointerSessionRef.current = false;
      if (pointerCleanupTimerRef.current) {
        clearTimeout(pointerCleanupTimerRef.current);
        pointerCleanupTimerRef.current = null;
      }
      e.preventDefault();
      return;
    }

    if (ignoreKeyClickRef.current) {
      ignoreKeyClickRef.current = false;
      e.preventDefault();
      return;
    }

    if (!armed) {
      setArmed(true);
      clearArmTimer();
      armTimerRef.current = setTimeout(() => {
        armTimerRef.current = null;
        setArmed(false);
      }, 3500);
      return;
    }

    clearArmTimer();
    setArmed(false);
    onConfirm();
  }

  function handleBlur() {
    clearHoldTimer();
    clearArmTimer();
    setHolding(false);
    setArmed(false);
  }

  const displayLabel = busy ? (busyLabel ?? label) : armed ? "Press again to confirm" : label;
  const showInlineHint = Boolean(hint && hintPosition === "inline" && !busy && !armed);

  const ariaLabel = busy
    ? (busyLabel ?? label)
    : armed
      ? "Press again to confirm"
      : `${label}. Hold to confirm, or press Enter or Space twice.`;

  const buttonNode = (
    <button
      type="button"
      disabled={isDisabled}
      aria-label={ariaLabel}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerAbort}
      onPointerCancel={handlePointerAbort}
      onKeyDown={handleKeyDown}
      onClick={handleClick}
      onBlur={handleBlur}
      className={`relative inline-flex touch-none select-none items-center justify-center overflow-hidden border text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5c1a24] disabled:cursor-not-allowed disabled:opacity-50 ${
        armed
          ? "border-[#5c1a24] bg-[#5c1a24] text-[#fbf9f6]"
          : "border-[#5c1a24]/35 bg-[#5c1a24]/10 text-[#5c1a24] hover:bg-[#5c1a24]/20"
      } ${className}`}
    >
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
        <span>{displayLabel}</span>
        {showInlineHint && (
          <span className="text-[10px] font-normal opacity-75">{hint}</span>
        )}
      </span>

      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#5c1a24] text-[#fbf9f6]"
        style={{
          clipPath: holding ? "inset(0 0% 0 0)" : "inset(0 100% 0 0)",
          transitionProperty: "clip-path",
          transitionDuration: holding ? `${holdDurationMs}ms` : "200ms",
          transitionTimingFunction: holding ? "linear" : "ease-out",
        }}
      >
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <span>{displayLabel}</span>
          {showInlineHint && (
            <span className="text-[10px] font-normal opacity-80">{hint}</span>
          )}
        </span>
      </span>

      <span className="sr-only" aria-live="polite">
        {armed ? "Armed. Press again to confirm." : ""}
      </span>
    </button>
  );

  if (hint && hintPosition === "below") {
    return (
      <div className="inline-flex flex-col items-start gap-1">
        {buttonNode}
        <span className="text-[11px] text-[#6f5f63]">{hint}</span>
      </div>
    );
  }

  return buttonNode;
}
