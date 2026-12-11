import {useEffect, useState, type ReactNode} from "react";

export interface CountdownParts { hours: number; minutes: number; seconds: number; totalSeconds: number; }

export function getCountdownParts(remainingMs: number): CountdownParts {
  const totalSeconds = Number.isFinite(remainingMs) ? Math.max(0, Math.ceil(remainingMs / 1000)) : 0;
  return {hours: Math.floor(totalSeconds / 3600), minutes: Math.floor(totalSeconds / 60) % 60,
    seconds: totalSeconds % 60, totalSeconds};
}

export function formatCountdown(parts: CountdownParts, showHours = false) {
  const pad = (value: number) => String(value).padStart(2, "0");
  return (showHours || parts.hours ? pad(parts.hours) + ":" : "") + pad(parts.minutes) + ":" + pad(parts.seconds);
}

/** Read a deadline expressed as a Unix timestamp in milliseconds. Null stops the clock. */
export function useCountdown(deadline: number | null) {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (deadline === null || !Number.isFinite(deadline)) return;
    let timeout: ReturnType<typeof setTimeout>;
    function update() {
      const remaining = deadline! - Date.now();
      setTick(previous => previous + 1);
      if (remaining > 0) timeout = setTimeout(update, remaining % 1000 || 1000);
    }
    update();
    return () => clearTimeout(timeout);
  }, [deadline]);
  void tick;
  return deadline === null || !Number.isFinite(deadline) ? 0 : Math.max(0, deadline - Date.now());
}

export interface CountdownDisplayProps {
  remainingMs: number;
  label?: string;
  showHours?: boolean;
  className?: string;
  render?: (parts: CountdownParts) => ReactNode;
}

export function CountdownDisplay({
  remainingMs, label = "Time remaining", showHours, className, render,
}: CountdownDisplayProps) {
  const parts = getCountdownParts(remainingMs);
  return (
    <span role="timer" aria-label={label}
      className={["di-countdown",className].filter(Boolean).join(" ")}
      data-finished={parts.totalSeconds === 0 || undefined}>
      {render ? render(parts) : formatCountdown(parts,showHours)}
    </span>
  );
}
