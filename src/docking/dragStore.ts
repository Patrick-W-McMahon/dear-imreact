import type { Box, HitResult } from "./hitTest.js";

/** What the drag overlay draws. Kept outside React state so moving the pointer only re-renders the overlay. */
export interface DragVisual {
  /** Pointer position in container pixels. */
  pointer: { x: number; y: number };
  /** Text shown in the chip that follows the pointer. */
  label: string;
  hit: HitResult;
  /** Where a floating drop would put the window. */
  floatPreview: Box | null;
}

export interface DragStore {
  get(): DragVisual | null;
  set(v: DragVisual | null): void;
  subscribe(fn: () => void): () => void;
}

export function createDragStore(): DragStore {
  let value: DragVisual | null = null;
  const listeners = new Set<() => void>();
  return {
    get: () => value,
    set(v) {
      value = v;
      listeners.forEach((l) => l());
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}
