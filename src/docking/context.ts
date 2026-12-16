import * as React from "react";
import type { DockLayout, DropTarget, FloatingRect, NodeId, PanelId, PanelRegistry } from "./types.js";

/** Commands for changing the layout from inside or outside panels. */
export interface DockApi {
  /** The current layout. */
  getLayout(): DockLayout;
  /** Replace the layout. */
  setLayout(layout: DockLayout): void;
  /** Add a panel (or activate it if it's already shown). */
  addPanel(panelId: PanelId, target?: DropTarget): void;
  /** Remove a panel's tab. */
  closePanel(panelId: PanelId): void;
  /** Show a panel's tab and raise its window. */
  activatePanel(panelId: PanelId): void;
  /** Move a panel to a target. */
  movePanel(panelId: PanelId, target: DropTarget): void;
  /** Float a panel in its own window. Without a rect it opens near the middle. */
  floatPanel(panelId: PanelId, rect?: FloatingRect): void;
}

/** Internal wiring shared by the docking components. */
export interface DockInternals {
  api: DockApi;
  layout: DockLayout;
  panels: PanelRegistry;
  mounted: boolean;
  idPrefix: string;
  focusedGroup: NodeId | null;
  setFocusedGroup(nodeId: NodeId | null): void;
  getHost(panelId: PanelId): HTMLDivElement | undefined;
  commit(next: DockLayout): void;
  startTabDrag(e: React.PointerEvent, panelId: PanelId, nodeId: NodeId, windowId: NodeId | null): void;
  startNodeDrag(e: React.PointerEvent, nodeId: NodeId, windowId: NodeId | null): void;
  startDividerDrag(e: React.PointerEvent, splitId: NodeId, index: number): void;
  startResize(e: React.PointerEvent, windowId: NodeId, edges: ResizeEdges): void;
  raiseWindow(windowId: NodeId): void;
}

export interface ResizeEdges {
  left?: boolean;
  right?: boolean;
  top?: boolean;
  bottom?: boolean;
}

export const DockContext = React.createContext<DockInternals | null>(null);

export function useDockInternals(): DockInternals {
  const ctx = React.useContext(DockContext);
  if (!ctx) throw new Error("Dear ImReact: docking components must be used inside <DockArea>.");
  return ctx;
}

/** Layout commands for the nearest `<DockArea>`. */
export function useDockApi(): DockApi {
  return useDockInternals().api;
}

/** Information about the panel a component is rendered in. */
export interface PanelInfo {
  id: PanelId;
  /** The tab group holding the panel. */
  nodeId: NodeId;
  /** Floating window id, or null when docked. */
  windowId: NodeId | null;
  isFloating: boolean;
  /** True when the panel's tab is the visible one. */
  isActive: boolean;
  close(): void;
  activate(): void;
  float(rect?: FloatingRect): void;
}

export const PanelContext = React.createContext<PanelInfo | null>(null);

/** Information and commands for the panel this component is rendered in. */
export function usePanel(): PanelInfo {
  const ctx = React.useContext(PanelContext);
  if (!ctx) throw new Error("Dear ImReact: usePanel() must be called inside a docked panel.");
  return ctx;
}

/** useLayoutEffect in the browser, useEffect on the server (no warning). */
export const useIsomorphicLayoutEffect = typeof document !== "undefined" ? React.useLayoutEffect : React.useEffect;
