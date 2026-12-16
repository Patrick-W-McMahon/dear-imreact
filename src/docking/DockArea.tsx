import * as React from "react";
import { createPortal } from "react-dom";
import {
  activatePanel,
  addPanel,
  bringWindowToFront,
  clampFloatingRect,
  createLayout,
  findNode,
  findPanel,
  getPanelIds,
  moveFloating,
  moveNode,
  movePanel,
  removePanel,
  resizeSizes,
  setSplitSizes,
  MIN_FLOATING_HEIGHT,
  MIN_FLOATING_WIDTH,
} from "./model.js";
import { hitTest, type Box, type HitResult, type MeasuredGroup, type MeasuredWindow } from "./hitTest.js";
import {
  DockContext,
  useIsomorphicLayoutEffect,
  type DockApi,
  type DockInternals,
  type ResizeEdges,
} from "./context.js";
import { createDragStore } from "./dragStore.js";
import { DragOverlay } from "./DragOverlay.js";
import { FloatingWindowView, NodeView, PanelScope } from "./views.js";
import type { DockLayout, DropTarget, FloatingRect, LayoutNode, NodeId, PanelDefinition, PanelId, PanelRegistry } from "./types.js";
import { domSafe } from "./ids.js";

export interface DockAreaProps {
  /** Every panel that can appear, by id. */
  panels: PanelRegistry;
  /** Controlled layout. Pair with `onLayoutChange`. */
  layout?: DockLayout;
  /** Starting layout when uncontrolled. */
  defaultLayout?: DockLayout;
  /** Called with every new layout (controlled and uncontrolled). */
  onLayoutChange?: (layout: DockLayout) => void;
  /** Share of the space a panel takes when docked against an edge. Default 0.5. */
  dockRatio?: number;
  /** Pixels the pointer must move before a drag starts. Default 4. */
  dragThreshold?: number;
  /** Shown when no panel is docked. */
  emptyContent?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  /** Accessible name for the whole area. */
  "aria-label"?: string;
}

type Session =
  | {
      type: "panel";
      pointerId: number;
      panelId: PanelId;
      nodeId: NodeId;
      panelCount: number;
      start: { x: number; y: number };
      dragging: boolean;
      size: { width: number; height: number };
      label: string;
    }
  | {
      type: "node";
      pointerId: number;
      nodeId: NodeId;
      windowId: NodeId | null;
      moveWindow: boolean;
      isRoot: boolean;
      start: { x: number; y: number };
      startRect: FloatingRect | null;
      dragging: boolean;
      size: { width: number; height: number };
      grab: { x: number; y: number };
      label: string;
    }
  | {
      type: "divider";
      pointerId: number;
      splitId: NodeId;
      index: number;
      start: number;
      total: number;
      sizes: number[];
      latest: number[];
      children: HTMLElement[];
      row: boolean;
    }
  | {
      type: "resize";
      pointerId: number;
      windowId: NodeId;
      edges: ResizeEdges;
      start: { x: number; y: number };
      startRect: FloatingRect;
      latest: FloatingRect;
    };

const DEFAULT_FLOAT = { width: 360, height: 260 };

function useStableId(): string {
  const id = React.useId();
  return `imr${domSafe(id)}`;
}

function labelOf(def: PanelDefinition | undefined, fallback: string): string {
  return def && typeof def.title === "string" ? def.title : fallback;
}

/**
 * A dockable workspace: tabbed panels in resizable splits, plus floating
 * windows. Drag a tab to move one panel, or the empty part of a tab bar to
 * move the whole group. Press Escape while dragging to cancel.
 */
export function DockArea(props: DockAreaProps) {
  const { panels, onLayoutChange, dockRatio = 0.5, dragThreshold = 4 } = props;
  const controlled = props.layout !== undefined;
  const [internal, setInternal] = React.useState<DockLayout>(
    () => props.defaultLayout ?? props.layout ?? createLayout(null),
  );
  const layout = controlled ? props.layout! : internal;

  const layoutRef = React.useRef(layout);
  layoutRef.current = layout;
  const onChangeRef = React.useRef(onLayoutChange);
  onChangeRef.current = onLayoutChange;

  const commit = React.useCallback(
    (next: DockLayout) => {
      if (next === layoutRef.current) return;
      layoutRef.current = next;
      if (!controlled) setInternal(next);
      onChangeRef.current?.(next);
    },
    [controlled],
  );

  const [mounted, setMounted] = React.useState(false);
  useIsomorphicLayoutEffect(() => setMounted(true), []);
  const [focusedGroup, setFocusedGroup] = React.useState<NodeId | null>(null);
  const idPrefix = useStableId();

  const containerRef = React.useRef<HTMLDivElement>(null);
  const storeRef = React.useRef(createDragStore());
  const store = storeRef.current;

  // ---------------------------------------------------------------- hosts
  // Each panel renders into its own element that moves between groups, so
  // panel state survives docking, undocking and tab moves.
  const hostsRef = React.useRef(new Map<PanelId, HTMLDivElement>());
  const getHost = React.useCallback(
    (panelId: PanelId) => {
      if (!mounted || typeof document === "undefined") return undefined;
      let host = hostsRef.current.get(panelId);
      if (!host) {
        host = document.createElement("div");
        host.className = "imr-panel-host";
        host.setAttribute("data-imr-panel", panelId);
        hostsRef.current.set(panelId, host);
      }
      return host;
    },
    [mounted],
  );
  const panelIds = getPanelIds(layout);
  React.useEffect(() => {
    const live = new Set(panelIds);
    for (const [id, host] of hostsRef.current) {
      if (!live.has(id)) {
        host.remove();
        hostsRef.current.delete(id);
      }
    }
  });

  // ---------------------------------------------------------------- api
  const api = React.useMemo<DockApi>(
    () => ({
      getLayout: () => layoutRef.current,
      setLayout: (l) => commit(l),
      addPanel: (id, target) => commit(addPanel(layoutRef.current, id, target, { ratio: dockRatio })),
      closePanel: (id) => commit(removePanel(layoutRef.current, id)),
      activatePanel: (id) => commit(activatePanel(layoutRef.current, id)),
      movePanel: (id, target) => commit(movePanel(layoutRef.current, id, target, { ratio: dockRatio })),
      floatPanel: (id, rect) => {
        const el = containerRef.current;
        const w = el?.clientWidth ?? 800;
        const h = el?.clientHeight ?? 600;
        const r = rect ?? {
          x: Math.max(0, (w - DEFAULT_FLOAT.width) / 2),
          y: Math.max(0, (h - DEFAULT_FLOAT.height) / 3),
          ...DEFAULT_FLOAT,
        };
        const l = layoutRef.current;
        const target: DropTarget = { kind: "float", rect: r };
        commit(findPanel(l, id) ? movePanel(l, id, target) : addPanel(l, id, target));
      },
    }),
    [commit, dockRatio],
  );

  // ---------------------------------------------------------------- drag
  const sessionRef = React.useRef<Session | null>(null);
  const frameRef = React.useRef<number | null>(null);
  const lastPointRef = React.useRef<{ x: number; y: number } | null>(null);
  const geometryRef = React.useRef<{ groups: MeasuredGroup[]; windows: MeasuredWindow[] } | null>(null);
  const windowElRef = React.useRef<HTMLElement | null>(null);

  const containerBox = () => containerRef.current!.getBoundingClientRect();
  const toLocal = (clientX: number, clientY: number) => {
    const c = containerBox();
    return { x: clientX - c.left, y: clientY - c.top };
  };

  const measure = () => {
    const root = containerRef.current!;
    const c = root.getBoundingClientRect();
    const rel = (el: Element): Box => {
      const r = el.getBoundingClientRect();
      return { left: r.left - c.left, top: r.top - c.top, width: r.width, height: r.height };
    };
    const order = new Map(layoutRef.current.floating.map((w, i) => [w.id, i + 1]));
    const groups: MeasuredGroup[] = [];
    root.querySelectorAll<HTMLElement>("[data-imr-group]").forEach((el) => {
      if (el.closest("[data-imr-area]") !== root) return; // skip nested DockAreas
      const windowId = el.getAttribute("data-imr-window") || null;
      const bar = el.querySelector(":scope > [data-imr-tabbar]");
      groups.push({
        nodeId: el.getAttribute("data-imr-group")!,
        windowId,
        zIndex: windowId ? order.get(windowId) ?? 0 : 0,
        rect: rel(el),
        tabBar: bar ? rel(bar) : { ...rel(el), height: 0 },
        tabs: bar ? Array.from(bar.querySelectorAll("[data-imr-tab]")).map(rel) : [],
      });
    });
    const windows: MeasuredWindow[] = [];
    root.querySelectorAll<HTMLElement>("[data-imr-window-frame]").forEach((el) => {
      if (el.closest("[data-imr-area]") !== root) return;
      const id = el.getAttribute("data-imr-window-frame")!;
      windows.push({ id, zIndex: order.get(id) ?? 0, rect: rel(el) });
    });
    geometryRef.current = { groups, windows };
  };

  const groupsInside = (nodeId: NodeId): Set<NodeId> => {
    const set = new Set<NodeId>();
    const hit = findNode(layoutRef.current, nodeId);
    const walk = (n: LayoutNode) => {
      set.add(n.id);
      if (n.type === "split") n.children.forEach(walk);
    };
    if (hit) walk(hit.node);
    return set;
  };

  const computeHit = (s: Session, p: { x: number; y: number }): { hit: HitResult; floatRect: FloatingRect | null } => {
    const el = containerRef.current!;
    const geo = geometryRef.current!;
    const container = { width: el.clientWidth, height: el.clientHeight };
    const l = layoutRef.current;
    if (s.type === "panel") {
      const hit = hitTest({
        point: p,
        container,
        groups: geo.groups,
        windows: geo.windows,
        hasRoot: l.root !== null,
        source: { kind: "panel", nodeId: s.nodeId, panelCount: s.panelCount },
        ratio: dockRatio,
      });
      const floatRect = clampFloatingRect(
        { x: p.x - Math.min(60, s.size.width / 2), y: p.y - 14, ...s.size },
        container,
      );
      return { hit, floatRect };
    }
    if (s.type === "node") {
      const hit = hitTest({
        point: p,
        container,
        groups: geo.groups,
        windows: geo.windows,
        hasRoot: l.root !== null,
        source: { kind: "node", nodeId: s.nodeId, windowId: s.windowId, isRoot: s.isRoot },
        excludeGroups: groupsInside(s.nodeId),
        excludeWindow: s.moveWindow ? s.windowId : null,
        ratio: dockRatio,
      });
      const floatRect = clampFloatingRect({ x: p.x - s.grab.x, y: p.y - s.grab.y, ...s.size }, container);
      return { hit, floatRect };
    }
    throw new Error("unreachable");
  };

  const endSession = (cancelled: boolean) => {
    const s = sessionRef.current;
    sessionRef.current = null;
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    frameRef.current = null;
    document.removeEventListener("pointermove", onMove, true);
    document.removeEventListener("pointerup", onUp, true);
    document.removeEventListener("pointercancel", onCancel, true);
    document.removeEventListener("keydown", onKey, true);
    store.set(null);
    containerRef.current?.classList.remove("imr-dragging");
    if (!s) return;

    if (cancelled) {
      // Put imperatively-moved elements back to where the layout says.
      if (s.type === "node" && s.moveWindow && s.startRect && windowElRef.current) {
        Object.assign(windowElRef.current.style, { left: `${s.startRect.x}px`, top: `${s.startRect.y}px` });
      }
      if (s.type === "divider") s.children.forEach((c, i) => (c.style.flexGrow = String(s.sizes[i])));
      if (s.type === "resize" && windowElRef.current) applyRect(windowElRef.current, s.startRect);
      windowElRef.current = null;
      return;
    }

    const l = layoutRef.current;
    const p = lastPointRef.current;
    if (s.type === "divider") {
      commit(setSplitSizes(l, s.splitId, s.latest));
    } else if (s.type === "resize") {
      const el = containerRef.current!;
      commit(moveFloating(l, s.windowId, clampFloatingRect(s.latest, { width: el.clientWidth, height: el.clientHeight })));
    } else if (s.dragging && p) {
      const { hit, floatRect } = computeHit(s, p);
      if (s.type === "panel") {
        if (hit.target) commit(movePanel(l, s.panelId, hit.target, { ratio: dockRatio }));
        else if (hit.zone === "float" && floatRect) commit(movePanel(l, s.panelId, { kind: "float", rect: floatRect }));
      } else {
        if (hit.target) commit(moveNode(l, s.nodeId, hit.target, { ratio: dockRatio }));
        else if (hit.zone === "float" && floatRect) {
          if (s.moveWindow && s.windowId) commit(moveFloating(l, s.windowId, floatRect));
          else commit(moveNode(l, s.nodeId, { kind: "float", rect: floatRect }));
        } else if (s.moveWindow && s.startRect && windowElRef.current) {
          applyRect(windowElRef.current, s.startRect);
        }
      }
    }
    windowElRef.current = null;
  };

  const frame = () => {
    frameRef.current = null;
    const s = sessionRef.current;
    const p = lastPointRef.current;
    if (!s || !p) return;

    if (s.type === "divider") {
      const delta = (s.row ? p.x : p.y) - s.start;
      s.latest = resizeSizes(s.sizes, s.index, delta, s.total);
      s.children.forEach((c, i) => (c.style.flexGrow = String(s.latest[i])));
      return;
    }
    if (s.type === "resize") {
      const dx = p.x - s.start.x;
      const dy = p.y - s.start.y;
      const r = { ...s.startRect };
      if (s.edges.right) r.width = Math.max(MIN_FLOATING_WIDTH, s.startRect.width + dx);
      if (s.edges.bottom) r.height = Math.max(MIN_FLOATING_HEIGHT, s.startRect.height + dy);
      if (s.edges.left) {
        r.width = Math.max(MIN_FLOATING_WIDTH, s.startRect.width - dx);
        r.x = s.startRect.x + s.startRect.width - r.width;
      }
      if (s.edges.top) {
        r.height = Math.max(MIN_FLOATING_HEIGHT, s.startRect.height - dy);
        r.y = s.startRect.y + s.startRect.height - r.height;
      }
      s.latest = r;
      if (windowElRef.current) applyRect(windowElRef.current, r);
      return;
    }

    if (!s.dragging) {
      if (Math.hypot(p.x - s.start.x, p.y - s.start.y) < dragThreshold) return;
      s.dragging = true;
      measure();
      containerRef.current?.classList.add("imr-dragging");
    }
    const { hit, floatRect } = computeHit(s, p);
    if (s.type === "node" && s.moveWindow && s.startRect && windowElRef.current) {
      const r = clampFloatingRect(
        { ...s.startRect, x: s.startRect.x + p.x - s.start.x, y: s.startRect.y + p.y - s.start.y },
        { width: containerRef.current!.clientWidth, height: containerRef.current!.clientHeight },
      );
      Object.assign(windowElRef.current.style, { left: `${r.x}px`, top: `${r.y}px` });
    }
    const showFloat = !(s.type === "node" && s.moveWindow);
    store.set({
      pointer: p,
      label: s.label,
      hit,
      floatPreview: showFloat && floatRect ? { left: floatRect.x, top: floatRect.y, width: floatRect.width, height: floatRect.height } : null,
    });
  };

  // Listener functions must be stable for add/removeEventListener.
  const handlers = React.useRef({ frame, endSession });
  handlers.current = { frame, endSession };
  const onMove = React.useCallback((e: PointerEvent) => {
    const s = sessionRef.current;
    if (!s || e.pointerId !== s.pointerId || !containerRef.current) return;
    e.preventDefault();
    const c = containerRef.current.getBoundingClientRect();
    lastPointRef.current = { x: e.clientX - c.left, y: e.clientY - c.top };
    if (frameRef.current === null) frameRef.current = requestAnimationFrame(() => handlers.current.frame());
  }, []);
  const onUp = React.useCallback((e: PointerEvent) => {
    const s = sessionRef.current;
    if (!s || e.pointerId !== s.pointerId || !containerRef.current) return;
    const c = containerRef.current.getBoundingClientRect();
    lastPointRef.current = { x: e.clientX - c.left, y: e.clientY - c.top };
    // Flush the last frame so the drop uses the final position.
    if (frameRef.current !== null) {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    }
    handlers.current.frame();
    handlers.current.endSession(false);
  }, []);
  const onCancel = React.useCallback((e: PointerEvent) => {
    const s = sessionRef.current;
    if (s && e.pointerId === s.pointerId) handlers.current.endSession(true);
  }, []);
  const onKey = React.useCallback((e: KeyboardEvent) => {
    if (e.key === "Escape" && sessionRef.current) {
      e.preventDefault();
      e.stopPropagation();
      handlers.current.endSession(true);
    }
  }, []);

  React.useEffect(() => () => handlers.current.endSession(true), []);

  const begin = (e: React.PointerEvent, s: Session) => {
    if (sessionRef.current) handlers.current.endSession(true);
    sessionRef.current = s;
    lastPointRef.current = toLocal(e.clientX, e.clientY);
    try {
      (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
    } catch {
      // Capture is a nicety; document listeners still see the events.
    }
    document.addEventListener("pointermove", onMove, true);
    document.addEventListener("pointerup", onUp, true);
    document.addEventListener("pointercancel", onCancel, true);
    document.addEventListener("keydown", onKey, true);
  };

  // Mouse: left button only. Touch and pen: the first contact only.
  const isPrimary = (e: React.PointerEvent) => (e.pointerType === "mouse" ? e.button === 0 : e.isPrimary !== false);

  const internals: DockInternals = {
    api,
    layout,
    panels,
    mounted,
    idPrefix,
    focusedGroup,
    setFocusedGroup: (id) => setFocusedGroup((cur) => (cur === id ? cur : id)),
    getHost,
    commit,
    raiseWindow: (windowId) => commit(bringWindowToFront(layoutRef.current, windowId)),

    startTabDrag(e, panelId, nodeId, windowId) {
      if (!isPrimary(e)) return;
      e.preventDefault();
      (e.currentTarget as HTMLElement).focus({ preventScroll: true });
      commit(activatePanel(layoutRef.current, panelId));
      const loc = findPanel(layoutRef.current, panelId);
      const groupEl = (e.currentTarget as HTMLElement).closest("[data-imr-group]") as HTMLElement | null;
      const w = windowId ? layoutRef.current.floating.find((f) => f.id === windowId) : null;
      const size = w
        ? { width: w.rect.width, height: w.rect.height }
        : {
            width: Math.max(MIN_FLOATING_WIDTH, Math.min(480, groupEl?.offsetWidth || DEFAULT_FLOAT.width)),
            height: Math.max(MIN_FLOATING_HEIGHT, Math.min(360, groupEl?.offsetHeight || DEFAULT_FLOAT.height)),
          };
      const local = toLocal(e.clientX, e.clientY);
      begin(e, {
        type: "panel",
        pointerId: e.pointerId,
        panelId,
        nodeId,
        panelCount: loc?.node.panels.length ?? 1,
        start: local,
        dragging: false,
        size,
        label: labelOf(panels[panelId], panelId),
      });
    },

    startNodeDrag(e, nodeId, windowId) {
      if (!isPrimary(e)) return;
      e.preventDefault();
      const l = layoutRef.current;
      const w = windowId ? l.floating.find((f) => f.id === windowId) : undefined;
      const moveWindow = !!w && w.node.id === nodeId;
      const local = toLocal(e.clientX, e.clientY);
      const hit = findNode(l, nodeId);
      const first = hit ? (hit.node.type === "tabs" ? hit.node.active : getPanelIds({ ...l, root: hit.node, floating: [] })[0]) : nodeId;
      const groupEl = (e.currentTarget as HTMLElement).closest("[data-imr-group]") as HTMLElement | null;
      if (moveWindow && w) {
        windowElRef.current = (e.currentTarget as HTMLElement).closest("[data-imr-window-frame]");
        if (!isTopWindow(l, w.id)) commit(bringWindowToFront(l, w.id));
      }
      const size = w
        ? { width: w.rect.width, height: w.rect.height }
        : {
            width: Math.max(MIN_FLOATING_WIDTH, Math.min(480, groupEl?.offsetWidth || DEFAULT_FLOAT.width)),
            height: Math.max(MIN_FLOATING_HEIGHT, Math.min(360, groupEl?.offsetHeight || DEFAULT_FLOAT.height)),
          };
      const grab = w ? { x: local.x - w.rect.x, y: local.y - w.rect.y } : { x: Math.min(60, size.width / 2), y: 14 };
      const count = hit && hit.node.type === "tabs" ? hit.node.panels.length : 0;
      const firstLabel = labelOf(panels[first], first);
      begin(e, {
        type: "node",
        pointerId: e.pointerId,
        nodeId,
        windowId,
        moveWindow,
        isRoot: l.root?.id === nodeId,
        start: local,
        startRect: w ? { ...w.rect } : null,
        dragging: false,
        size,
        grab,
        label: count > 1 ? `${firstLabel} +${count - 1}` : firstLabel,
      });
    },

    startDividerDrag(e, splitId, index) {
      if (!isPrimary(e)) return;
      e.preventDefault();
      const divider = e.currentTarget as HTMLElement;
      divider.focus({ preventScroll: true });
      const splitEl = divider.parentElement!;
      const hit = findNode(layoutRef.current, splitId);
      if (!hit || hit.node.type !== "split") return;
      const row = hit.node.direction === "row";
      const children = Array.from(splitEl.children).filter((c) => c.hasAttribute("data-imr-split-child")) as HTMLElement[];
      const dividerSpace = Array.from(splitEl.children)
        .filter((c) => c.hasAttribute("data-imr-divider"))
        .reduce((sum, d) => sum + (row ? (d as HTMLElement).offsetWidth : (d as HTMLElement).offsetHeight), 0);
      const total = (row ? splitEl.clientWidth : splitEl.clientHeight) - dividerSpace;
      const local = toLocal(e.clientX, e.clientY);
      begin(e, {
        type: "divider",
        pointerId: e.pointerId,
        splitId,
        index,
        start: row ? local.x : local.y,
        total,
        sizes: hit.node.sizes,
        latest: hit.node.sizes,
        children,
        row,
      });
    },

    startResize(e, windowId, edges) {
      if (!isPrimary(e)) return;
      e.preventDefault();
      e.stopPropagation();
      const l = layoutRef.current;
      const w = l.floating.find((f) => f.id === windowId);
      if (!w) return;
      windowElRef.current = (e.currentTarget as HTMLElement).closest("[data-imr-window-frame]");
      begin(e, {
        type: "resize",
        pointerId: e.pointerId,
        windowId,
        edges,
        start: toLocal(e.clientX, e.clientY),
        startRect: { ...w.rect },
        latest: { ...w.rect },
      });
    },
  };

  // Keep floating windows reachable when the area shrinks.
  React.useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => {
      const l = layoutRef.current;
      if (!l.floating.length || sessionRef.current) return;
      const bounds = { width: el.clientWidth, height: el.clientHeight };
      let next = l;
      for (const w of l.floating) {
        const r = clampFloatingRect(w.rect, bounds);
        if (r.x !== w.rect.x || r.y !== w.rect.y || r.width !== w.rect.width || r.height !== w.rect.height) {
          next = moveFloating(next, w.id, r);
        }
      }
      commit(next);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [commit]);

  const topWindowId = layout.floating.length ? layout.floating[layout.floating.length - 1].id : null;

  return (
    <DockContext.Provider value={internals}>
      <div
        ref={containerRef}
        className={`imr-dock${props.className ? ` ${props.className}` : ""}`}
        style={props.style}
        data-imr-area=""
        role="application"
        aria-label={props["aria-label"] ?? "Dockable panels"}
      >
        <div className="imr-dock-root">
          {layout.root ? (
            <NodeView node={layout.root} windowId={null} />
          ) : (
            <div className="imr-empty">{props.emptyContent ?? null}</div>
          )}
        </div>
        {layout.floating.map((w, i) => (
          <FloatingWindowView key={w.id} window={w} zIndex={10 + i} isTop={w.id === topWindowId} />
        ))}
        <DragOverlay store={store} />
      </div>
      {mounted
        ? panelIds.map((id) => {
            const host = getHost(id);
            return host ? createPortal(<PanelScope panelId={id} def={panels[id]} />, host, id) : null;
          })
        : null}
    </DockContext.Provider>
  );
}

function isTopWindow(l: DockLayout, id: NodeId) {
  return l.floating.length > 0 && l.floating[l.floating.length - 1].id === id;
}

function applyRect(el: HTMLElement, r: FloatingRect) {
  Object.assign(el.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.width}px`, height: `${r.height}px` });
}
