import * as React from "react";
import type { Box } from "./hitTest.js";
import type { DragStore } from "./dragStore.js";

const boxStyle = (b: Box): React.CSSProperties => ({ left: b.left, top: b.top, width: b.width, height: b.height });

/** Draws the drop preview, guide buttons and pointer chip while dragging. */
export function DragOverlay({ store }: { store: DragStore }) {
  const v = React.useSyncExternalStore(store.subscribe, store.get, () => null);
  if (!v) return null;
  const { hit } = v;
  return (
    <div className="imr-overlay" aria-hidden="true">
      {hit.rootCompass.map((b) => (
        <div
          key={`root-${b.zone}`}
          className={`imr-compass imr-compass-root imr-compass-${b.zone}${hit.zone === b.zone && hit.target?.kind === "root" ? " imr-compass-hot" : ""}`}
          style={boxStyle(b.rect)}
        />
      ))}
      {hit.compass.map((b) => (
        <div
          key={b.zone}
          className={`imr-compass imr-compass-${b.zone}${hit.zone === b.zone && hit.target?.kind !== "root" ? " imr-compass-hot" : ""}`}
          style={boxStyle(b.rect)}
        />
      ))}
      {hit.preview ? <div className={`imr-preview imr-preview-${hit.zone}`} style={boxStyle(hit.preview)} /> : null}
      {hit.zone === "float" && v.floatPreview ? <div className="imr-preview imr-preview-float" style={boxStyle(v.floatPreview)} /> : null}
      {hit.insertMarker ? (
        <div
          className="imr-insert-marker"
          style={{ left: hit.insertMarker.x - 1, top: hit.insertMarker.top, height: hit.insertMarker.height }}
        />
      ) : null}
      <div className="imr-drag-chip" style={{ left: v.pointer.x + 12, top: v.pointer.y + 12 }}>
        {hit.zone === "float" ? v.label + " · Float" : v.label}
      </div>
    </div>
  );
}
