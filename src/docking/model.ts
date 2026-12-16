/**
 * Pure, immutable operations on a DockLayout.
 *
 * Every function returns a new layout (or the same object when nothing
 * changed) and never mutates its input. All results are normalized:
 *   - no empty tabs nodes and no splits with fewer than two children,
 *   - no split nested directly inside a split of the same direction,
 *   - split sizes are positive and sum to 1,
 *   - each panel id appears at most once,
 *   - every tabs node's `active` is one of its panels.
 */
import type {
  DockLayout,
  DockSide,
  DropTarget,
  FloatingRect,
  FloatingWindow,
  LayoutNode,
  NodeId,
  PanelId,
  SplitDirection,
  SplitNode,
  TabsNode,
} from "./types.js";

/** Share of the space a panel gets when docked against an edge. */
export const DEFAULT_DOCK_RATIO = 0.5;

/** Smallest size, in pixels, a floating window can be resized to. */
export const MIN_FLOATING_WIDTH = 120;
export const MIN_FLOATING_HEIGHT = 80;

// ---------------------------------------------------------------------------
// Builders
// ---------------------------------------------------------------------------

export interface TabsSpec {
  type: "tabs";
  id?: NodeId;
  panels: PanelId[];
  active?: PanelId;
}

export interface SplitSpec {
  type: "split";
  id?: NodeId;
  direction: SplitDirection;
  children: NodeSpec[];
  sizes?: number[];
}

export type NodeSpec = TabsSpec | SplitSpec;

export interface FloatingSpec {
  id?: NodeId;
  node: NodeSpec;
  rect: FloatingRect;
}

/** A group of tabs. The first panel is active unless `active` is given. */
export function tabs(panels: PanelId[], options: { active?: PanelId; id?: NodeId } = {}): TabsSpec {
  return { type: "tabs", panels, active: options.active, id: options.id };
}

/** Children side by side, left to right. */
export function row(children: NodeSpec[], sizes?: number[], id?: NodeId): SplitSpec {
  return { type: "split", direction: "row", children, sizes, id };
}

/** Children stacked, top to bottom. */
export function column(children: NodeSpec[], sizes?: number[], id?: NodeId): SplitSpec {
  return { type: "split", direction: "column", children, sizes, id };
}

/**
 * Build a normalized layout from a compact description.
 *
 * ```ts
 * createLayout(row([tabs(["files"]), tabs(["editor", "preview"])], [0.25, 0.75]))
 * ```
 *
 * Node ids are assigned deterministically ("n1", "n2", ...), so the same call
 * gives the same layout on the server and in the browser.
 */
export function createLayout(root: NodeSpec | null, floating: FloatingSpec[] = []): DockLayout {
  const ids = new IdAllocator();
  // Reserve explicit ids first so generated ones never collide with them.
  const reserve = (spec: NodeSpec) => {
    if (spec.id) ids.reserve(spec.id);
    if (spec.type === "split") spec.children.forEach(reserve);
  };
  if (root) reserve(root);
  floating.forEach((f) => {
    if (f.id) ids.reserve(f.id);
    reserve(f.node);
  });

  const build = (spec: NodeSpec): LayoutNode => {
    const id = spec.id ?? ids.next();
    if (spec.type === "tabs") {
      return { type: "tabs", id, panels: [...spec.panels], active: spec.active ?? spec.panels[0] ?? "" };
    }
    const children = spec.children.map(build);
    const sizes = spec.sizes && spec.sizes.length === children.length ? [...spec.sizes] : children.map(() => 1);
    return { type: "split", id, direction: spec.direction, children, sizes };
  };

  return normalizeLayout({
    version: 1,
    root: root ? build(root) : null,
    floating: floating.map((f) => ({ id: f.id ?? ids.next(), node: build(f.node), rect: { ...f.rect } })),
  });
}

/** An empty layout. */
export function emptyLayout(): DockLayout {
  return { version: 1, root: null, floating: [] };
}

// ---------------------------------------------------------------------------
// Ids
// ---------------------------------------------------------------------------

class IdAllocator {
  private used = new Set<string>();
  private counter = 0;
  reserve(id: string) {
    this.used.add(id);
    const m = /^n(\d+)$/.exec(id);
    if (m) this.counter = Math.max(this.counter, Number(m[1]));
  }
  next(): string {
    let id: string;
    do {
      id = `n${++this.counter}`;
    } while (this.used.has(id));
    this.used.add(id);
    return id;
  }
}

function allocatorFor(layout: DockLayout): IdAllocator {
  const ids = new IdAllocator();
  forEachNode(layout, (node) => ids.reserve(node.id));
  layout.floating.forEach((w) => ids.reserve(w.id));
  return ids;
}

// ---------------------------------------------------------------------------
// Queries
// ---------------------------------------------------------------------------

/** Calls `fn` for every node, docked tree first, then floating windows back to front. */
export function forEachNode(layout: DockLayout, fn: (node: LayoutNode, windowId: NodeId | null) => void): void {
  const walk = (node: LayoutNode, windowId: NodeId | null) => {
    fn(node, windowId);
    if (node.type === "split") node.children.forEach((c) => walk(c, windowId));
  };
  if (layout.root) walk(layout.root, null);
  layout.floating.forEach((w) => walk(w.node, w.id));
}

export interface PanelLocation {
  /** The tabs node holding the panel. */
  node: TabsNode;
  /** Position of the panel's tab. */
  index: number;
  /** Floating window id, or null when docked. */
  windowId: NodeId | null;
}

/** Where a panel lives, or null when it isn't in the layout. */
export function findPanel(layout: DockLayout, panelId: PanelId): PanelLocation | null {
  let found: PanelLocation | null = null;
  forEachNode(layout, (node, windowId) => {
    if (found || node.type !== "tabs") return;
    const index = node.panels.indexOf(panelId);
    if (index >= 0) found = { node, index, windowId };
  });
  return found;
}

/** A node by id, with the floating window that holds it (null when docked). */
export function findNode(layout: DockLayout, nodeId: NodeId): { node: LayoutNode; windowId: NodeId | null } | null {
  let found: { node: LayoutNode; windowId: NodeId | null } | null = null;
  forEachNode(layout, (node, windowId) => {
    if (!found && node.id === nodeId) found = { node, windowId };
  });
  return found;
}

/** Every panel id in the layout. */
export function getPanelIds(layout: DockLayout): PanelId[] {
  const ids: PanelId[] = [];
  forEachNode(layout, (node) => {
    if (node.type === "tabs") ids.push(...node.panels);
  });
  return ids;
}

/** True when the layout shows the panel. */
export function hasPanel(layout: DockLayout, panelId: PanelId): boolean {
  return findPanel(layout, panelId) !== null;
}

function containsNode(node: LayoutNode, nodeId: NodeId): boolean {
  if (node.id === nodeId) return true;
  return node.type === "split" && node.children.some((c) => containsNode(c, nodeId));
}

function collectPanels(node: LayoutNode, out: PanelId[] = []): PanelId[] {
  if (node.type === "tabs") out.push(...node.panels);
  else node.children.forEach((c) => collectPanels(c, out));
  return out;
}

// ---------------------------------------------------------------------------
// Normalization
// ---------------------------------------------------------------------------

function normalizeSizes(sizes: number[], count: number): number[] {
  const raw = Array.from({ length: count }, (_, i) => {
    const s = sizes[i];
    return typeof s === "number" && Number.isFinite(s) && s > 0 ? s : NaN;
  });
  const valid = raw.filter((s) => !Number.isNaN(s));
  const fallback = valid.length ? valid.reduce((a, b) => a + b, 0) / valid.length : 1;
  const filled = raw.map((s) => (Number.isNaN(s) ? fallback : s));
  const total = filled.reduce((a, b) => a + b, 0);
  return filled.map((s) => s / total);
}

function normalizeNode(node: LayoutNode, seen: Set<PanelId>): LayoutNode | null {
  if (node.type === "tabs") {
    const panels = node.panels.filter((p) => {
      if (typeof p !== "string" || seen.has(p)) return false;
      seen.add(p);
      return true;
    });
    if (panels.length === 0) return null;
    const active = panels.includes(node.active) ? node.active : panels[0];
    if (panels.length === node.panels.length && active === node.active) return node;
    return { ...node, panels, active };
  }

  const kids: LayoutNode[] = [];
  const kidSizes: number[] = [];
  const sizes = normalizeSizes(node.sizes, node.children.length);
  node.children.forEach((child, i) => {
    const n = normalizeNode(child, seen);
    if (!n) return;
    if (n.type === "split" && n.direction === node.direction) {
      // Flatten a same-direction split into its parent.
      n.children.forEach((grandchild, j) => {
        kids.push(grandchild);
        kidSizes.push(sizes[i] * n.sizes[j]);
      });
    } else {
      kids.push(n);
      kidSizes.push(sizes[i]);
    }
  });
  if (kids.length === 0) return null;
  if (kids.length === 1) return kids[0];
  const finalSizes = normalizeSizes(kidSizes, kids.length);
  const unchanged =
    kids.length === node.children.length &&
    kids.every((k, i) => k === node.children[i]) &&
    finalSizes.every((s, i) => Math.abs(s - node.sizes[i]) < 1e-9);
  return unchanged ? node : { ...node, children: kids, sizes: finalSizes };
}

function normalizeRect(rect: FloatingRect): FloatingRect {
  const num = (v: unknown, d: number) => (typeof v === "number" && Number.isFinite(v) ? v : d);
  return {
    x: Math.round(num(rect.x, 0)),
    y: Math.round(num(rect.y, 0)),
    width: Math.round(Math.max(MIN_FLOATING_WIDTH, num(rect.width, 320))),
    height: Math.round(Math.max(MIN_FLOATING_HEIGHT, num(rect.height, 240))),
  };
}

/** Repairs a layout so it meets every rule listed at the top of this file. */
export function normalizeLayout(layout: DockLayout): DockLayout {
  const seen = new Set<PanelId>();
  const root = layout.root ? normalizeNode(layout.root, seen) : null;
  let floatingChanged = false;
  const floating: FloatingWindow[] = [];
  for (const w of layout.floating) {
    const node = normalizeNode(w.node, seen);
    if (!node) {
      floatingChanged = true;
      continue;
    }
    const rect = normalizeRect(w.rect);
    const sameRect =
      rect.x === w.rect.x && rect.y === w.rect.y && rect.width === w.rect.width && rect.height === w.rect.height;
    if (node === w.node && sameRect) floating.push(w);
    else {
      floatingChanged = true;
      floating.push({ ...w, node, rect: sameRect ? w.rect : rect });
    }
  }
  if (root === layout.root && !floatingChanged && layout.version === 1) return layout;
  return { version: 1, root, floating: floatingChanged ? floating : layout.floating };
}

// ---------------------------------------------------------------------------
// Tree editing helpers
// ---------------------------------------------------------------------------

/** Replace the node with `nodeId` by `fn(node)`; `null` removes it. */
function replaceNode(
  layout: DockLayout,
  nodeId: NodeId,
  fn: (node: LayoutNode) => LayoutNode | null,
): DockLayout {
  const visit = (node: LayoutNode): LayoutNode | null | undefined => {
    if (node.id === nodeId) return fn(node);
    if (node.type !== "split") return undefined;
    for (let i = 0; i < node.children.length; i++) {
      const r = visit(node.children[i]);
      if (r === undefined) continue;
      const children = [...node.children];
      const sizes = [...node.sizes];
      if (r === null) {
        children.splice(i, 1);
        sizes.splice(i, 1);
      } else {
        children[i] = r;
      }
      return { ...node, children, sizes };
    }
    return undefined;
  };

  if (layout.root) {
    const r = visit(layout.root);
    if (r !== undefined) return { ...layout, root: r };
  }
  for (let i = 0; i < layout.floating.length; i++) {
    const w = layout.floating[i];
    const r = visit(w.node);
    if (r === undefined) continue;
    const floating = [...layout.floating];
    if (r === null) floating.splice(i, 1);
    else floating[i] = { ...w, node: r };
    return { ...layout, floating };
  }
  return layout;
}

function sideDirection(side: DockSide): SplitDirection {
  return side === "left" || side === "right" ? "row" : "column";
}

function sideFirst(side: DockSide): boolean {
  return side === "left" || side === "top";
}

function wrapWithSide(
  existing: LayoutNode,
  incoming: LayoutNode,
  side: DockSide,
  ratio: number,
  id: NodeId,
): SplitNode {
  const r = clamp(ratio, 0.05, 0.95);
  const first = sideFirst(side);
  return {
    type: "split",
    id,
    direction: sideDirection(side),
    children: first ? [incoming, existing] : [existing, incoming],
    sizes: first ? [r, 1 - r] : [1 - r, r],
  };
}

function clamp(v: number, min: number, max: number) {
  return Math.min(max, Math.max(min, v));
}

/** Detach a node subtree. Returns the layout without it and the subtree. */
function detachNode(layout: DockLayout, nodeId: NodeId): { layout: DockLayout; node: LayoutNode } | null {
  const hit = findNode(layout, nodeId);
  if (!hit) return null;
  const without = replaceNode(layout, nodeId, () => null);
  return { layout: normalizeLayout(without), node: hit.node };
}

// ---------------------------------------------------------------------------
// Insertion
// ---------------------------------------------------------------------------

export interface InsertOptions {
  /** Share of the space the inserted node takes for edge and root targets. */
  ratio?: number;
}

/**
 * Place a node subtree (whose panels are not in the layout yet) at a target.
 * Returns the layout unchanged when the target doesn't exist.
 */
export function insertNode(
  layout: DockLayout,
  incoming: LayoutNode,
  target: DropTarget,
  options: InsertOptions = {},
): DockLayout {
  const ratio = options.ratio ?? DEFAULT_DOCK_RATIO;
  const ids = allocatorFor(layout);
  // Give the incoming subtree ids that can't collide with the layout's.
  const reId = (node: LayoutNode): LayoutNode => {
    const id = node.id.startsWith("__") || findNode(layout, node.id) ? ids.next() : node.id;
    ids.reserve(id);
    return node.type === "tabs" ? { ...node, id } : { ...node, id, children: node.children.map(reId) };
  };
  const node = reId(incoming);

  switch (target.kind) {
    case "tabs": {
      const hit = findNode(layout, target.nodeId);
      if (!hit || hit.node.type !== "tabs") return layout;
      const panels = collectPanels(node);
      const activeIncoming = node.type === "tabs" ? node.active : panels[0];
      const result = replaceNode(layout, target.nodeId, (t) => {
        const tabsNode = t as TabsNode;
        const at = clamp(target.index ?? tabsNode.panels.length, 0, tabsNode.panels.length);
        const merged = [...tabsNode.panels];
        merged.splice(at, 0, ...panels);
        return { ...tabsNode, panels: merged, active: activeIncoming };
      });
      return bringWindowToFront(normalizeLayout(result), hit.windowId);
    }
    case "edge": {
      const hit = findNode(layout, target.nodeId);
      if (!hit) return layout;
      const splitId = ids.next();
      const result = replaceNode(layout, target.nodeId, (existing) =>
        wrapWithSide(existing, node, target.side, ratio, splitId),
      );
      return bringWindowToFront(normalizeLayout(result), hit.windowId);
    }
    case "root": {
      if (!layout.root) return normalizeLayout({ ...layout, root: node });
      const root = wrapWithSide(layout.root, node, target.side, ratio, ids.next());
      return normalizeLayout({ ...layout, root });
    }
    case "float": {
      const window: FloatingWindow = { id: ids.next(), node, rect: normalizeRect(target.rect) };
      return normalizeLayout({ ...layout, floating: [...layout.floating, window] });
    }
  }
}

/** True when moving `nodeId` (or the panel, when given) onto `target` would change nothing or is impossible. */
function isNoopTarget(layout: DockLayout, nodeId: NodeId, target: DropTarget): boolean {
  if (target.kind !== "tabs" && target.kind !== "edge") return false;
  const moving = findNode(layout, nodeId);
  if (!moving) return true;
  // Can't drop a node into itself or its own descendants.
  return containsNode(moving.node, target.nodeId);
}

// ---------------------------------------------------------------------------
// Public operations
// ---------------------------------------------------------------------------

/**
 * Add a panel. If it's already in the layout it's activated instead.
 * Without a target it joins the first tabs node of the docked tree
 * (or becomes the docked tree when that is empty).
 */
export function addPanel(layout: DockLayout, panelId: PanelId, target?: DropTarget, options?: InsertOptions): DockLayout {
  if (hasPanel(layout, panelId)) return activatePanel(layout, panelId);
  const node: TabsNode = { type: "tabs", id: "__new", panels: [panelId], active: panelId };
  if (!target) {
    const first = firstTabs(layout.root);
    target = first ? { kind: "tabs", nodeId: first.id } : { kind: "root", side: "left" };
  }
  return insertNode(layout, node, target, options);
}

function firstTabs(node: LayoutNode | null): TabsNode | null {
  if (!node) return null;
  if (node.type === "tabs") return node;
  for (const c of node.children) {
    const t = firstTabs(c);
    if (t) return t;
  }
  return null;
}

/** Remove a panel. The neighbouring tab becomes active. */
export function removePanel(layout: DockLayout, panelId: PanelId): DockLayout {
  const loc = findPanel(layout, panelId);
  if (!loc) return layout;
  const result = replaceNode(layout, loc.node.id, (n) => {
    const t = n as TabsNode;
    const panels = t.panels.filter((p) => p !== panelId);
    if (panels.length === 0) return null;
    const active = t.active === panelId ? panels[Math.min(loc.index, panels.length - 1)] : t.active;
    return { ...t, panels, active };
  });
  return normalizeLayout(result);
}

/** Alias of `removePanel`, for readability in close handlers. */
export const closePanel = removePanel;

/**
 * Move one panel to a target. Dropping a panel onto its own tab group moves
 * its tab to `index`; dropping onto an edge of the group it is alone in does
 * nothing.
 */
export function movePanel(layout: DockLayout, panelId: PanelId, target: DropTarget, options?: InsertOptions): DockLayout {
  const loc = findPanel(layout, panelId);
  if (!loc) return layout;

  // Reorder inside the same tab group.
  if (target.kind === "tabs" && target.nodeId === loc.node.id) {
    const count = loc.node.panels.length;
    let index = clamp(target.index ?? count, 0, count);
    if (index > loc.index) index -= 1;
    if (index === loc.index && loc.node.active === panelId) return layout;
    const panels = loc.node.panels.filter((p) => p !== panelId);
    panels.splice(index, 0, panelId);
    return replaceNode(layout, loc.node.id, (n) => ({ ...(n as TabsNode), panels, active: panelId }));
  }

  // Splitting the group a panel is alone in would just recreate it.
  if (target.kind === "edge" && target.nodeId === loc.node.id && loc.node.panels.length === 1) return layout;

  // A panel that is alone in a floating window: floating it again is just a move.
  if (target.kind === "float" && loc.windowId && loc.node.panels.length === 1) {
    const w = layout.floating.find((f) => f.id === loc.windowId);
    if (w && w.node.type === "tabs") return moveFloating(layout, w.id, target.rect);
  }

  const without = removePanel(layout, panelId);
  if ((target.kind === "tabs" || target.kind === "edge") && !findNode(without, target.nodeId)) return layout;
  const node: TabsNode = { type: "tabs", id: "__moved", panels: [panelId], active: panelId };
  return insertNode(without, node, target, options);
}

/**
 * Move a whole node (a tab group, or a split from a floating window) to a
 * target. Used when a tab bar or a floating window's title is dragged.
 */
export function moveNode(layout: DockLayout, nodeId: NodeId, target: DropTarget, options?: InsertOptions): DockLayout {
  if (isNoopTarget(layout, nodeId, target)) return layout;
  const hit = findNode(layout, nodeId);
  if (!hit) return layout;

  if (target.kind === "float") {
    const w = hit.windowId ? layout.floating.find((f) => f.id === hit.windowId) : undefined;
    if (w && w.node.id === nodeId) return moveFloating(layout, w.id, target.rect);
  }

  const detached = detachNode(layout, nodeId);
  if (!detached) return layout;
  if ((target.kind === "tabs" || target.kind === "edge") && !findNode(detached.layout, target.nodeId)) return layout;
  return insertNode(detached.layout, detached.node, target, options);
}

/** Show a panel's tab, and bring its floating window to the front. */
export function activatePanel(layout: DockLayout, panelId: PanelId): DockLayout {
  const loc = findPanel(layout, panelId);
  if (!loc) return layout;
  const updated =
    loc.node.active === panelId
      ? layout
      : replaceNode(layout, loc.node.id, (n) => ({ ...(n as TabsNode), active: panelId }));
  return bringWindowToFront(updated, loc.windowId);
}

/** The id of the active panel in a tabs node. */
export function getActivePanel(layout: DockLayout, nodeId: NodeId): PanelId | null {
  const hit = findNode(layout, nodeId);
  return hit && hit.node.type === "tabs" ? hit.node.active : null;
}

/** Set the size weights of a split. */
export function setSplitSizes(layout: DockLayout, splitId: NodeId, sizes: number[]): DockLayout {
  const hit = findNode(layout, splitId);
  if (!hit || hit.node.type !== "split" || sizes.length !== hit.node.children.length) return layout;
  const normalized = normalizeSizes(sizes, sizes.length);
  return replaceNode(layout, splitId, (n) => ({ ...(n as SplitNode), sizes: normalized }));
}

/**
 * New sizes after dragging the divider between child `index` and `index + 1`
 * by `deltaPx`. Only those two children change, and neither shrinks below
 * `minPx` (unless it was already smaller).
 */
export function resizeSizes(sizes: number[], index: number, deltaPx: number, totalPx: number, minPx = 40): number[] {
  if (index < 0 || index >= sizes.length - 1 || totalPx <= 0) return sizes;
  const a = sizes[index] * totalPx;
  const b = sizes[index + 1] * totalPx;
  const pair = a + b;
  const lo = Math.min(minPx, a);
  const hi = pair - Math.min(minPx, b);
  const newA = clamp(a + deltaPx, lo, Math.max(lo, hi));
  const next = [...sizes];
  next[index] = newA / totalPx;
  next[index + 1] = (pair - newA) / totalPx;
  return next;
}

/** Move or resize a floating window. */
export function moveFloating(layout: DockLayout, windowId: NodeId, rect: FloatingRect): DockLayout {
  const i = layout.floating.findIndex((w) => w.id === windowId);
  if (i < 0) return layout;
  const floating = [...layout.floating];
  floating[i] = { ...floating[i], rect: normalizeRect(rect) };
  return { ...layout, floating };
}

/** Raise a floating window above the others. */
export function bringWindowToFront(layout: DockLayout, windowId: NodeId | null): DockLayout {
  if (!windowId) return layout;
  const i = layout.floating.findIndex((w) => w.id === windowId);
  if (i < 0 || i === layout.floating.length - 1) return layout;
  const floating = [...layout.floating];
  const [w] = floating.splice(i, 1);
  floating.push(w);
  return { ...layout, floating };
}

/**
 * Keep a floating rect reachable inside `bounds`: at least `keep` pixels of
 * the window stay on screen horizontally, and the title bar never leaves the
 * top or bottom edge.
 */
export function clampFloatingRect(
  rect: FloatingRect,
  bounds: { width: number; height: number },
  keep = 48,
  titleHeight = 28,
): FloatingRect {
  if (bounds.width <= 0 || bounds.height <= 0) return rect;
  const width = Math.min(rect.width, Math.max(MIN_FLOATING_WIDTH, bounds.width));
  const height = Math.min(rect.height, Math.max(MIN_FLOATING_HEIGHT, bounds.height));
  const x = clamp(rect.x, keep - width, bounds.width - keep);
  const y = clamp(rect.y, 0, Math.max(0, bounds.height - titleHeight));
  return { x: Math.round(x), y: Math.round(y), width, height };
}
