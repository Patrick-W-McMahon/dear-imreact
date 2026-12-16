/**
 * Serializable layout types for the docking system.
 *
 * A layout is plain JSON: it holds panel ids, never React elements, so it can
 * be saved to storage, sent over the network and restored later. The content
 * for each id comes from the `panels` prop of `<DockArea>`, so it always
 * renders with current props.
 */

export type PanelId = string;
export type NodeId = string;

export type SplitDirection = "row" | "column";

export type DockSide = "left" | "right" | "top" | "bottom";

/** A group of panels shown as tabs. */
export interface TabsNode {
  type: "tabs";
  id: NodeId;
  /** Panel ids in tab order. Never empty in a normalized layout. */
  panels: PanelId[];
  /** The visible tab. Always one of `panels` in a normalized layout. */
  active: PanelId;
}

/** A row or column of child nodes separated by draggable dividers. */
export interface SplitNode {
  type: "split";
  id: NodeId;
  direction: SplitDirection;
  /** Two or more children in a normalized layout. */
  children: LayoutNode[];
  /** One weight per child. Normalized layouts keep them summing to 1. */
  sizes: number[];
}

export type LayoutNode = TabsNode | SplitNode;

export interface FloatingRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** A window that floats above the docked area. */
export interface FloatingWindow {
  id: NodeId;
  node: LayoutNode;
  rect: FloatingRect;
}

export interface DockLayout {
  /** Format version, for future migrations. */
  version: 1;
  /** The docked tree. `null` when nothing is docked. */
  root: LayoutNode | null;
  /** Floating windows, back to front. */
  floating: FloatingWindow[];
}

/** Where a dragged panel (or group) lands. */
export type DropTarget =
  /** Add as a tab to a tabs node, at `index` (end when omitted). */
  | { kind: "tabs"; nodeId: NodeId; index?: number }
  /** Split a tabs node and place the panel on one side of it. */
  | { kind: "edge"; nodeId: NodeId; side: DockSide }
  /** Dock along an outer edge of the whole docked area. */
  | { kind: "root"; side: DockSide }
  /** Float in a new window. */
  | { kind: "float"; rect: FloatingRect };

/** Describes one panel: its tab title and content. */
export interface PanelDefinition {
  title: React.ReactNode;
  /** Content to render. Use `render` instead for lazy content. */
  content?: React.ReactNode;
  /** Called to render the content; takes precedence over `content`. */
  render?: () => React.ReactNode;
  /** Show a close button on the tab. Defaults to true. */
  closable?: boolean;
  /** Optional icon shown before the title. */
  icon?: React.ReactNode;
}

export type PanelRegistry = Record<PanelId, PanelDefinition>;
