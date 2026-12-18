import React, {useId, useRef, useState} from "react";

export type PaginationVariant = "numbered" | "compact" | "jump";

export interface PaginationProps {
  /** Current page, starting at 1. The host updates this after a request. */
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
  /** Number of neighbors on either side of the current page (0 to 5). */
  siblingCount?: number;
  variant?: PaginationVariant;
  showFirstLast?: boolean;
  ariaLabel?: string;
  className?: string;
  labels?: {
    first?: string;
    last?: string;
    previous?: string;
    status?: (page: number, pageCount: number) => string;
    jump?: string;
    go?: string;
    invalidPage?: (pageCount: number) => string;
    next?: string;
    page?: (page: number) => string;
  };
}

const integer = (value: number, fallback: number) =>
  Number.isFinite(value) ? Math.min(Number.MAX_SAFE_INTEGER, Math.trunc(value)) : fallback;

/** A navigation control only: no routing, fetching, or internal page state. */
export function Pagination({
  page, pageCount, onPageChange, siblingCount = 1, variant = "numbered",
  showFirstLast = false, ariaLabel = "Pagination", className, labels,
}: PaginationProps) {
  const jumpInput = useRef<HTMLInputElement>(null);
  const jumpErrorId = useId();
  const [invalid, setInvalid] = useState(false);
  const count = integer(pageCount, 0);
  if (count < 2) return null;
  const current = Math.min(count, Math.max(1, integer(page, 1)));
  const siblings = Math.max(0, Math.min(5, integer(siblingCount, 1)));
  // Keep a similarly sized window at the beginning, middle, and end.
  const width = 2 * siblings + 5;
  const start = current <= siblings + 3 ? 2
    : current >= count - siblings - 2 ? Math.max(2, count - width + 3)
    : current - siblings;
  const end = current >= count - siblings - 2 ? count - 1
    : current <= siblings + 3 ? Math.min(count - 1, width - 2)
    : Math.min(count - 1, current + siblings);
  const pages = count <= width ? Array.from({length: count}, (_, i) => i + 1)
    : [1, ...Array.from({length: end - start + 1}, (_, i) => start + i), count];

  const request = (target: number) => {
    if (target >= 1 && target <= count && target !== current) onPageChange(target);
  };
  const jump = () => {
    const input = jumpInput.current;
    if (!input) return;
    const value = input.value.trim();
    const target = Number(value);
    if (!/^\d+$/.test(value) || !Number.isSafeInteger(target) || target < 1 || target > count) {
      setInvalid(true);
      input.focus();
      return;
    }
    setInvalid(false);
    request(target);
    input.value = "";
  };
  return <nav className={["di-pagination", className].filter(Boolean).join(" ")} aria-label={ariaLabel}>
    {showFirstLast ? <button type="button" disabled={current === 1} onClick={() => request(1)}>
      {labels?.first ?? "First"}
    </button> : null}
    <button type="button" className="di-pagination-step" disabled={current === 1} onClick={() => request(current - 1)}>
      {labels?.previous ?? "Previous"}
    </button>
    {variant === "numbered" ? <ol>
      {pages.map((value, index) => {
        const before = pages[index - 1];
        const button = (target: number) => <li key={target}><button
          type="button"
          aria-label={labels?.page?.(target) ?? `Page ${target}`}
          aria-current={target === current ? "page" : undefined}
          onClick={() => request(target)}
        >{target}</button></li>;
        return <React.Fragment key={value}>
          {index > 0 && value - before === 2 ? button(before + 1) : null}
          {index > 0 && value - before > 2 ? <li className="di-pagination-gap" aria-hidden="true">{"\u2026"}</li> : null}
          {button(value)}
        </React.Fragment>;
      })}
    </ol> : <span>{labels?.status?.(current, count) ?? `Page ${current} of ${count}`}</span>}
    <button type="button" className="di-pagination-step" disabled={current === count} onClick={() => request(current + 1)}>
      {labels?.next ?? "Next"}
    </button>
    {showFirstLast ? <button type="button" disabled={current === count} onClick={() => request(count)}>
      {labels?.last ?? "Last"}
    </button> : null}
    {variant === "jump" ? <span className="di-pagination-jump">
      <label>{labels?.jump ?? "Go to page"} <input ref={jumpInput} type="text" inputMode="numeric"
        aria-invalid={invalid || undefined} aria-describedby={invalid ? jumpErrorId : undefined}
        onChange={() => setInvalid(false)} onKeyDown={event => {
          if (event.key === "Enter" && !event.nativeEvent.isComposing) {
            event.preventDefault();
            jump();
          }
        }}/></label>
      <button type="button" onClick={jump}>{labels?.go ?? "Go"}</button>
      {invalid ? <span id={jumpErrorId} role="alert">
        {labels?.invalidPage?.(count) ?? `Enter a whole number from 1 to ${count}.`}
      </span> : null}
    </span> : null}
  </nav>;
}
