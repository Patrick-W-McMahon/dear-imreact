import {useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode} from "react";

export type ViewportTransform = {x: number; y: number; zoom: number};
export const defaultViewportTransform: ViewportTransform = {x: 0, y: 0, zoom: 1};

export interface PanZoomViewportProps {
  label: string;
  children: ReactNode;
  value?: ViewportTransform;
  defaultValue?: ViewportTransform;
  onChange?: (value: ViewportTransform) => void;
  minZoom?: number;
  maxZoom?: number;
  /** Opt into using the wheel over this view instead of scrolling the page. */
  wheelZoom?: boolean;
  controls?: boolean;
  className?: string;
}

/** Change scale without moving the content point beneath the anchor. */
export function zoomViewport(view: ViewportTransform, zoom: number, anchorX: number, anchorY: number) {
  const ratio = zoom / view.zoom;
  return {x: anchorX - (anchorX - view.x) * ratio, y: anchorY - (anchorY - view.y) * ratio, zoom};
}

export function PanZoomViewport({
  label, children, value, defaultValue = defaultViewportTransform, onChange,
  minZoom = .25, maxZoom = 4, wheelZoom = false, controls = true, className,
}: PanZoomViewportProps) {
  const bounds = {min: Number.isFinite(minZoom) && minZoom > 0 ? minZoom : .25,
    max: Number.isFinite(maxZoom) && maxZoom > 0 ? maxZoom : 4};
  const limit = (zoom: number) => Math.max(bounds.min, Math.min(Math.max(bounds.min, bounds.max), zoom));
  const [local, setLocal] = useState(defaultValue);
  const [panning, setPanning] = useState(false);
  const surface = useRef<HTMLDivElement>(null);
  const drag = useRef<{id: number; x: number; y: number; view: ViewportTransform} | null>(null);
  function fit(view: ViewportTransform): ViewportTransform {
    return {x: Number.isFinite(view.x) ? view.x : 0, y: Number.isFinite(view.y) ? view.y : 0,
      zoom: limit(Number.isFinite(view.zoom) ? view.zoom : 1)};
  }
  const view = fit(value ?? local);
  function change(next: ViewportTransform) {
    if (next.x === view.x && next.y === view.y && next.zoom === view.zoom) return;
    if (value === undefined) setLocal(next);
    onChange?.(next);
  }
  function zoomBy(factor: number, x?: number, y?: number) {
    const rect = surface.current?.getBoundingClientRect();
    change(zoomViewport(view, limit(view.zoom * factor), x ?? (rect?.width ?? 0) / 2, y ?? (rect?.height ?? 0) / 2));
  }
  function reset() { change(fit(defaultValue)); }
  useEffect(() => {
    const target = surface.current;
    if (!wheelZoom || !target) return;
    function wheel(event: WheelEvent) {
      const node = target!;
      if (event.deltaY === 0 || (event.target instanceof Element &&
          event.target.closest("input, select, textarea, [contenteditable=true], [data-panzoom-interactive]"))) return;
      event.preventDefault();
      const rect = node.getBoundingClientRect();
      zoomBy(event.deltaY < 0 ? 1.12 : 1 / 1.12,
        event.clientX - rect.left - node.clientLeft, event.clientY - rect.top - node.clientTop);
    }
    target.addEventListener("wheel", wheel, {passive:false});
    return () => target.removeEventListener("wheel", wheel);
  });
  function start(event: PointerEvent<HTMLDivElement>) {
    if (drag.current || !event.isPrimary || (event.button !== 0 && event.button !== 1)) return;
    const interactive = event.target instanceof Element && event.target.closest(
      "button, a, input, select, textarea, [tabindex], [role=button], [contenteditable=true], [data-panzoom-interactive]");
    if (event.button !== 1 && !event.altKey && interactive && interactive !== event.currentTarget && event.currentTarget.contains(interactive)) return;
    event.preventDefault();
    event.currentTarget.focus({preventScroll:true});
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {id:event.pointerId, x:event.clientX, y:event.clientY, view};
    setPanning(true);
  }
  function move(event: PointerEvent<HTMLDivElement>) {
    const origin = drag.current;
    if (origin?.id !== event.pointerId) return;
    change({...origin.view, x:origin.view.x + event.clientX - origin.x, y:origin.view.y + event.clientY - origin.y});
  }
  function stop(event: PointerEvent<HTMLDivElement>) {
    if (drag.current?.id !== event.pointerId) return;
    drag.current = null;
    setPanning(false);
  }
  function key(event: KeyboardEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget || event.altKey || event.ctrlKey || event.metaKey) return;
    const delta = event.shiftKey ? 96 : 32;
    switch (event.key) {
      case "+": case "=": zoomBy(1.25); break;
      case "-": zoomBy(.8); break;
      case "Home": case "0": reset(); break;
      case "ArrowLeft": change({...view,x:view.x + delta}); break;
      case "ArrowRight": change({...view,x:view.x - delta}); break;
      case "ArrowUp": change({...view,y:view.y + delta}); break;
      case "ArrowDown": change({...view,y:view.y - delta}); break;
      default: return;
    }
    event.preventDefault();
  }
  return (
    <section className={["di-viewport",className].filter(Boolean).join(" ")} aria-label={label}>
      {controls && <div className="di-viewport-toolbar" role="group" aria-label="View controls">
        <button type="button" aria-label="Zoom out" disabled={view.zoom <= bounds.min} onClick={() => zoomBy(.8)}>−</button>
        <span aria-label={"Zoom " + Math.round(view.zoom * 100) + "%"}>{Math.round(view.zoom * 100)}%</span>
        <button type="button" aria-label="Zoom in" disabled={view.zoom >= Math.max(bounds.min,bounds.max)} onClick={() => zoomBy(1.25)}>+</button>
        <button type="button" onClick={reset}>Reset view</button>
      </div>}
      <div ref={surface} className="di-viewport-surface" tabIndex={0} role="group" aria-label={label + " canvas"}
        data-panning={panning || undefined} onKeyDown={key}
        onPointerDown={start} onPointerMove={move} onPointerUp={stop}
        onPointerCancel={stop} onLostPointerCapture={stop}>
        <div className="di-viewport-content" style={{transform:"translate(" + view.x + "px, " + view.y + "px) scale(" + view.zoom + ")"}}>
          {children}
        </div>
      </div>
    </section>
  );
}
