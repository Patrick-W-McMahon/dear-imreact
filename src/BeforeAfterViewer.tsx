import {useRef, useState, type PointerEvent, type ReactNode} from "react";

export interface BeforeAfterViewerProps {
  /** Presentational layers sharing the same viewport; hosts own framing and zoom. */
  before: ReactNode;
  after: ReactNode;
  /** Visible labels, also used to announce the current split. */
  beforeLabel?: string;
  afterLabel?: string;
  label?: string;
  /** Percentage of the viewport occupied by the before layer (0–100). */
  position?: number;
  defaultPosition?: number;
  onPositionChange?: (position: number) => void;
  /** Sets the common viewport aspect ratio; defaults to "16 / 9". */
  aspectRatio?: string | number;
}

export function normalizeComparisonPosition(position: number): number {
  return Number.isFinite(position) ? Math.round(Math.min(100, Math.max(0, position))) : 50;
}

export function comparisonPositionAt(clientX: number, left: number, width: number, fallback: number): number {
  return width > 0 && Number.isFinite(width) && Number.isFinite(clientX - left)
    ? normalizeComparisonPosition((clientX - left) / width * 100)
    : normalizeComparisonPosition(fallback);
}

export function BeforeAfterViewer({
  before, after, beforeLabel = "Before", afterLabel = "After", label = "Before and after comparison",
  position, defaultPosition = 50, onPositionChange, aspectRatio = "16 / 9",
}: BeforeAfterViewerProps) {
  const [internalPosition, setInternalPosition] = useState(() => normalizeComparisonPosition(defaultPosition));
  const split = normalizeComparisonPosition(position ?? internalPosition);
  const dragPointer = useRef<number | null>(null);
  const lastPosition = useRef(split);

  const update = (next: number) => {
    if (position === undefined) setInternalPosition(next);
    onPositionChange?.(next);
  };

  const updateFromPointer = (event: PointerEvent<HTMLInputElement>) => {
    const {left, width} = event.currentTarget.getBoundingClientRect();
    const next = comparisonPositionAt(event.clientX, left, width, split);
    if (next !== lastPosition.current) {
      lastPosition.current = next;
      update(next);
    }
  };

  return (
    <div className="di-before-after" style={{aspectRatio}} role="group" aria-label={label}>
      <div className="di-before-after__layer">{after}</div>
      <div className="di-before-after__layer" style={{clipPath: `inset(0 ${100 - split}% 0 0)`}}>{before}</div>
      <span aria-hidden="true" className="di-before-after__label di-before-after__label--before" hidden={split === 0}>{beforeLabel}</span>
      <span aria-hidden="true" className="di-before-after__label di-before-after__label--after" hidden={split === 100}>{afterLabel}</span>
      <input className="di-before-after__input" type="range" dir="ltr" min={0} max={100} step={1} value={split}
        aria-label={label}
        aria-valuetext={`${beforeLabel} ${split}%, ${afterLabel} ${100 - split}%`}
        onChange={event => update(event.currentTarget.valueAsNumber)}
        onPointerDown={event => {
          if (event.button !== 0 || dragPointer.current !== null) return;
          event.preventDefault();
          event.currentTarget.focus({preventScroll: true});
          event.currentTarget.setPointerCapture(event.pointerId);
          dragPointer.current = event.pointerId;
          lastPosition.current = split;
          updateFromPointer(event);
        }}
        onPointerMove={event => {
          if (dragPointer.current === event.pointerId) updateFromPointer(event);
        }}
        onPointerUp={event => {
          if (dragPointer.current === event.pointerId) {
            updateFromPointer(event);
            dragPointer.current = null;
          }
        }}
        onLostPointerCapture={event => {
          if (dragPointer.current === event.pointerId) dragPointer.current = null;
        }}
        onPointerCancel={event => {
          if (dragPointer.current === event.pointerId) dragPointer.current = null;
        }}
      />
      <div className="di-before-after__divider" aria-hidden="true" style={{left: `${split}%`}}>
        <span className="di-before-after__handle">
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="m9 7-5 5 5 5m6-10 5 5-5 5" />
          </svg>
        </span>
      </div>
    </div>
  );
}
