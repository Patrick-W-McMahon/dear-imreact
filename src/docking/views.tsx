import * as React from "react";
import { findPanel, movePanel, removePanel, resizeSizes, setSplitSizes } from "./model.js";
import { DockContext, PanelContext, useDockInternals, useIsomorphicLayoutEffect, type PanelInfo } from "./context.js";
import type { FloatingWindow, LayoutNode, PanelDefinition, PanelId, SplitNode, TabsNode } from "./types.js";
import { domSafe } from "./ids.js";

const KEY_STEP = 16;
const KEY_STEP_LARGE = 64;
const MIN_PANE_PX = 40;

export function renderPanelContent(def: PanelDefinition | undefined, panelId: string): React.ReactNode {
  if (!def) return <div className="imr-missing">Unknown panel “{panelId}”</div>;
  return def.render ? def.render() : def.content;
}

export function NodeView({ node, windowId }: { node: LayoutNode; windowId: string | null }) {
  return node.type === "tabs" ? (
    <TabGroup node={node} windowId={windowId} />
  ) : (
    <SplitView node={node} windowId={windowId} />
  );
}

function SplitView({ node, windowId }: { node: SplitNode; windowId: string | null }) {
  const dock = useDockInternals();
  const ref = React.useRef<HTMLDivElement>(null);
  const isRow = node.direction === "row";

  const onDividerKey = (e: React.KeyboardEvent, index: number) => {
    const back = isRow ? "ArrowLeft" : "ArrowUp";
    const fwd = isRow ? "ArrowRight" : "ArrowDown";
    const el = ref.current;
    if (!el) return;
    const total = (isRow ? el.clientWidth : el.clientHeight) || 1000;
    let delta = 0;
    if (e.key === back) delta = -(e.shiftKey ? KEY_STEP_LARGE : KEY_STEP);
    else if (e.key === fwd) delta = e.shiftKey ? KEY_STEP_LARGE : KEY_STEP;
    else if (e.key === "Home") delta = -total;
    else if (e.key === "End") delta = total;
    else return;
    e.preventDefault();
    const sizes = resizeSizes(node.sizes, index, delta, total, MIN_PANE_PX);
    dock.commit(setSplitSizes(dock.api.getLayout(), node.id, sizes));
  };

  const parts: React.ReactNode[] = [];
  node.children.forEach((child, i) => {
    if (i > 0) {
      const before = node.sizes.slice(0, i).reduce((a, b) => a + b, 0);
      parts.push(
        <div
          key={`d-${child.id}`}
          className="imr-divider"
          role="separator"
          aria-orientation={isRow ? "vertical" : "horizontal"}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(before * 100)}
          aria-label="Resize panels"
          tabIndex={0}
          data-imr-divider=""
          onPointerDown={(e) => dock.startDividerDrag(e, node.id, i - 1)}
          onKeyDown={(e) => onDividerKey(e, i - 1)}
        />,
      );
    }
    parts.push(
      <div
        key={child.id}
        className="imr-split-child"
        data-imr-split-child=""
        style={{ flexGrow: node.sizes[i], flexShrink: 1, flexBasis: 0 }}
      >
        <NodeView node={child} windowId={windowId} />
      </div>,
    );
  });

  return (
    <div
      ref={ref}
      className={`imr-split imr-split-${node.direction}`}
      data-imr-split={node.id}
    >
      {parts}
    </div>
  );
}

function TabGroup({ node, windowId }: { node: TabsNode; windowId: string | null }) {
  const dock = useDockInternals();
  const slotRef = React.useRef<HTMLDivElement>(null);
  const tabRefs = React.useRef(new Map<string, HTMLDivElement>());
  const prefix = dock.idPrefix;
  const regionId = `${prefix}-region-${domSafe(node.id)}`;
  const tabId = (p: string) => `${prefix}-tab-${domSafe(p)}`;
  const focused = dock.focusedGroup === node.id;

  // Move each panel's persistent host element into this group's body.
  useIsomorphicLayoutEffect(() => {
    const slot = slotRef.current;
    if (!slot || !dock.mounted) return;
    const hosts: HTMLElement[] = [];
    node.panels.forEach((p, i) => {
      const host = dock.getHost(p);
      if (!host) return;
      hosts.push(host);
      const at = slot.children[i] ?? null;
      if (at !== host) slot.insertBefore(host, at);
      host.hidden = p !== node.active;
    });
    Array.from(slot.children).forEach((c) => {
      if (!hosts.includes(c as HTMLElement)) slot.removeChild(c);
    });
  });

  const focusTab = (p: string) => tabRefs.current.get(p)?.focus();

  const onTabKey = (e: React.KeyboardEvent, panelId: string, index: number) => {
    const n = node.panels.length;
    let next: number | null = null;
    if (e.key === "ArrowRight") next = (index + 1) % n;
    else if (e.key === "ArrowLeft") next = (index - 1 + n) % n;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = n - 1;

    if (next !== null && e.altKey && e.shiftKey && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
      // Reorder: Alt+Shift+Arrow moves the tab.
      e.preventDefault();
      const to = e.key === "ArrowRight" ? Math.min(n, index + 2) : Math.max(0, index - 1);
      dock.commit(movePanel(dock.api.getLayout(), panelId, { kind: "tabs", nodeId: node.id, index: to }));
      requestAnimationFrame(() => focusTab(panelId));
      return;
    }
    if (next !== null) {
      e.preventDefault();
      const target = node.panels[next];
      dock.api.activatePanel(target);
      focusTab(target);
      return;
    }
    if (e.key === "Delete" && dock.panels[panelId]?.closable !== false) {
      e.preventDefault();
      const neighbour = node.panels[index + 1] ?? node.panels[index - 1];
      dock.commit(removePanel(dock.api.getLayout(), panelId));
      if (neighbour) requestAnimationFrame(() => focusTab(neighbour));
    }
  };

  const activeDef = dock.panels[node.active];

  return (
    <div
      className={`imr-group${focused ? " imr-group-focused" : ""}`}
      data-imr-group={node.id}
      data-imr-window={windowId ?? ""}
      onPointerDownCapture={() => dock.setFocusedGroup(node.id)}
    >
      <div
        className="imr-tabbar"
        role="tablist"
        aria-orientation="horizontal"
        data-imr-tabbar=""
        onPointerDown={(e) => {
          if (e.target === e.currentTarget) dock.startNodeDrag(e, node.id, windowId);
        }}
      >
        {node.panels.map((p, i) => {
          const def = dock.panels[p];
          const active = p === node.active;
          const closable = def?.closable !== false;
          return (
            <div
              key={p}
              ref={(el) => {
                if (el) tabRefs.current.set(p, el);
                else tabRefs.current.delete(p);
              }}
              id={tabId(p)}
              className={`imr-tab${active ? " imr-tab-active" : ""}`}
              role="tab"
              aria-selected={active}
              aria-controls={regionId}
              tabIndex={active ? 0 : -1}
              data-imr-tab={p}
              title={typeof def?.title === "string" ? def.title : undefined}
              onPointerDown={(e) => dock.startTabDrag(e, p, node.id, windowId)}
              onAuxClick={(e) => {
                if (e.button === 1 && closable) dock.api.closePanel(p);
              }}
              onKeyDown={(e) => onTabKey(e, p, i)}
            >
              {def?.icon ? <span className="imr-tab-icon">{def.icon}</span> : null}
              <span className="imr-tab-title">{def ? def.title : p}</span>
              {closable ? (
                <button
                  type="button"
                  className="imr-tab-close"
                  tabIndex={-1}
                  aria-label={`Close ${typeof def?.title === "string" ? def.title : p}`}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    dock.api.closePanel(p);
                  }}
                >
                  ×
                </button>
              ) : null}
            </div>
          );
        })}
      </div>
      <div
        ref={slotRef}
        id={regionId}
        className="imr-group-body"
        role="tabpanel"
        aria-labelledby={tabId(node.active)}
      >
        {dock.mounted ? null : (
          <div className="imr-panel-host">
            <PanelScope panelId={node.active} def={activeDef} />
          </div>
        )}
      </div>
    </div>
  );
}

const HANDLES: Array<{ cls: string; edges: { left?: boolean; right?: boolean; top?: boolean; bottom?: boolean } }> = [
  { cls: "n", edges: { top: true } },
  { cls: "s", edges: { bottom: true } },
  { cls: "e", edges: { right: true } },
  { cls: "w", edges: { left: true } },
  { cls: "ne", edges: { top: true, right: true } },
  { cls: "nw", edges: { top: true, left: true } },
  { cls: "se", edges: { bottom: true, right: true } },
  { cls: "sw", edges: { bottom: true, left: true } },
];

export function FloatingWindowView({ window: w, zIndex, isTop }: { window: FloatingWindow; zIndex: number; isTop: boolean }) {
  const dock = useDockInternals();
  return (
    <div
      className={`imr-window${isTop ? " imr-window-top" : ""}`}
      data-imr-window-frame={w.id}
      role="dialog"
      aria-label="Floating panel"
      style={{ left: w.rect.x, top: w.rect.y, width: w.rect.width, height: w.rect.height, zIndex }}
      onPointerDownCapture={() => {
        if (!isTop) dock.raiseWindow(w.id);
      }}
    >
      {w.node.type === "split" ? (
        <div
          className="imr-window-grip"
          aria-hidden="true"
          onPointerDown={(e) => dock.startNodeDrag(e, w.node.id, w.id)}
        />
      ) : null}
      <div className="imr-window-content">
        <NodeView node={w.node} windowId={w.id} />
      </div>
      {HANDLES.map((h) => (
        <div
          key={h.cls}
          className={`imr-resize imr-resize-${h.cls}`}
          aria-hidden="true"
          onPointerDown={(e) => dock.startResize(e, w.id, h.edges)}
        />
      ))}
    </div>
  );
}

/** Provides `usePanel()` and renders one panel's content. */
export function PanelScope({ panelId, def }: { panelId: PanelId; def: PanelDefinition | undefined }) {
  const dock = React.useContext(DockContext)!;
  const loc = findPanel(dock.layout, panelId);
  const nodeId = loc?.node.id ?? "";
  const windowId = loc?.windowId ?? null;
  const isActive = loc?.node.active === panelId;
  const api = dock.api;
  const info = React.useMemo<PanelInfo>(
    () => ({
      id: panelId,
      nodeId,
      windowId,
      isFloating: windowId !== null,
      isActive,
      close: () => api.closePanel(panelId),
      activate: () => api.activatePanel(panelId),
      float: (rect) => api.floatPanel(panelId, rect),
    }),
    [panelId, nodeId, windowId, isActive, api],
  );
  return (
    <PanelContext.Provider value={info}>
      <PanelContent def={def} panelId={panelId} />
    </PanelContext.Provider>
  );
}

const PanelContent = React.memo(function PanelContent({ def, panelId }: { def: PanelDefinition | undefined; panelId: PanelId }) {
  return <>{renderPanelContent(def, panelId)}</>;
});
