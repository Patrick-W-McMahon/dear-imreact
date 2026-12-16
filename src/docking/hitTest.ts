/**
 * Working out where a dragged panel would land.
 *
 * Pure geometry: the React layer measures the DOM once per frame and passes
 * plain rectangles in container-local pixels, so this logic is easy to test.
 */
import type { DockSide, DropTarget, NodeId } from "./types.js";

export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface MeasuredGroup {
  nodeId: NodeId;
  /** Floating window id, or null when docked. */
  windowId: NodeId | null;
  /** Higher draws on top. Docked groups use 0. */
  zIndex: number;
  /** The whole group. */
  rect: Box;
  /** The tab strip. */
  tabBar: Box;
  /** Each tab, in order. */
  tabs: Box[];
}

export interface MeasuredWindow {
  id: NodeId;
  zIndex: number;
  rect: Box;
}

export type DropZone = "tabs" | "center" | DockSide | "root" | "float";

export interface HitTestInput {
  point: { x: number; y: number };
  container: { width: number; height: number };
  groups: MeasuredGroup[];
  windows: MeasuredWindow[];
  /** True when the docked area holds at least one panel. */
  hasRoot: boolean;
  /** What is being dragged. */
  source:
    | { kind: "panel"; nodeId: NodeId; panelCount: number }
    | { kind: "node"; nodeId: NodeId; windowId: NodeId | null; isRoot: boolean };
  /** Groups to ignore, such as the ones inside a dragged window. */
  excludeGroups?: ReadonlySet<NodeId>;
  /** A window to ignore, such as the one being dragged. */
  excludeWindow?: NodeId | null;
  /** Share of a group taken by an edge drop. Default 0.5. */
  ratio?: number;
  /** How close to the container edge, in px, a root drop starts. Default 28. */
  rootEdge?: number;
  /** Share of a group, from each edge, that counts as that edge. Default 0.25. */
  edgeFraction?: number;
  /** Size of the guide buttons drawn in a hovered group. Default 30. */
  compassSize?: number;
}

export interface CompassButton {
  zone: "center" | DockSide;
  rect: Box;
}

export interface HitResult {
  target: DropTarget | null;
  zone: DropZone | null;
  /** Where the panel would end up, to draw as a preview. */
  preview: Box | null;
  /** The group being hovered, if any. */
  group: MeasuredGroup | null;
  /** For tab drops: where to draw the insertion marker. */
  insertMarker: { x: number; top: number; height: number } | null;
  /** Guide buttons for the hovered group. */
  compass: CompassButton[];
  /** Guide buttons on the outer edges, for docking across the whole area. */
  rootCompass: CompassButton[];
}

const EMPTY: HitResult = { target: null, zone: null, preview: null, group: null, insertMarker: null, compass: [], rootCompass: [] };

export function contains(box: Box, p: { x: number; y: number }): boolean {
  return p.x >= box.left && p.x < box.left + box.width && p.y >= box.top && p.y < box.top + box.height;
}

/** The part of `box` a panel docked at `side` with `ratio` would take. */
export function sideBox(box: Box, side: DockSide, ratio: number): Box {
  const w = box.width * ratio;
  const h = box.height * ratio;
  switch (side) {
    case "left":
      return { left: box.left, top: box.top, width: w, height: box.height };
    case "right":
      return { left: box.left + box.width - w, top: box.top, width: w, height: box.height };
    case "top":
      return { left: box.left, top: box.top, width: box.width, height: h };
    case "bottom":
      return { left: box.left, top: box.top + box.height - h, width: box.width, height: h };
  }
}

/** The five guide buttons drawn in the middle of a group's body. */
export function compassFor(body: Box, size = 30, gap = 4): CompassButton[] {
  const cx = body.left + body.width / 2;
  const cy = body.top + body.height / 2;
  const at = (dx: number, dy: number): Box => ({
    left: cx - size / 2 + dx * (size + gap),
    top: cy - size / 2 + dy * (size + gap),
    width: size,
    height: size,
  });
  return [
    { zone: "center", rect: at(0, 0) },
    { zone: "left", rect: at(-1, 0) },
    { zone: "right", rect: at(1, 0) },
    { zone: "top", rect: at(0, -1) },
    { zone: "bottom", rect: at(0, 1) },
  ];
}

/** Guide buttons centered on each outer edge of the area. */
export function rootCompassFor(container: { width: number; height: number }, size = 30, inset = 8): CompassButton[] {
  const cx = container.width / 2 - size / 2;
  const cy = container.height / 2 - size / 2;
  return [
    { zone: "left", rect: { left: inset, top: cy, width: size, height: size } },
    { zone: "right", rect: { left: container.width - inset - size, top: cy, width: size, height: size } },
    { zone: "top", rect: { left: cx, top: inset, width: size, height: size } },
    { zone: "bottom", rect: { left: cx, top: container.height - inset - size, width: size, height: size } },
  ];
}

/** Insertion index for a tab drop: before the first tab whose middle is right of x. */
export function tabInsertIndex(tabs: Box[], x: number): number {
  for (let i = 0; i < tabs.length; i++) {
    if (x < tabs[i].left + tabs[i].width / 2) return i;
  }
  return tabs.length;
}

function bodyOf(group: MeasuredGroup): Box {
  const top = group.tabBar.top + group.tabBar.height;
  return { left: group.rect.left, top, width: group.rect.width, height: group.rect.top + group.rect.height - top };
}

/**
 * Decide the drop target under `point`.
 * Returns `target: null` when dropping there would change nothing.
 */
export function hitTest(input: HitTestInput): HitResult {
  const { point, container, source } = input;
  const ratio = input.ratio ?? 0.5;
  const rootEdge = input.rootEdge ?? 28;
  const edgeFraction = input.edgeFraction ?? 0.25;
  const exclude = input.excludeGroups ?? new Set<NodeId>();

  // 1. Floating windows sit on top: only groups in the top-most window under
  //    the pointer can be targets there.
  const windowsUnder = input.windows
    .filter((w) => w.id !== input.excludeWindow && contains(w.rect, point))
    .sort((a, b) => b.zIndex - a.zIndex);
  const topWindow = windowsUnder[0] ?? null;

  const candidates = input.groups
    .filter((g) => !exclude.has(g.nodeId) && (topWindow ? g.windowId === topWindow.id : g.windowId === null))
    .filter((g) => contains(g.rect, point))
    .sort((a, b) => b.zIndex - a.zIndex);

  // 2. Outer guide buttons dock across the whole area. They are drawn above
  //    everything, so they win when the pointer is on one.
  const isRootNode = source.kind === "node" && source.isRoot;
  const offerRoot = input.hasRoot && !isRootNode;
  const rootCompass = offerRoot ? rootCompassFor(container, input.compassSize ?? 30) : [];
  const base = { ...EMPTY, rootCompass };
  const rootButton = rootCompass.find((b) => contains(b.rect, point));
  if (rootButton && rootButton.zone !== "center") {
    const whole: Box = { left: 0, top: 0, width: container.width, height: container.height };
    return {
      ...base,
      target: { kind: "root", side: rootButton.zone },
      zone: rootButton.zone,
      preview: sideBox(whole, rootButton.zone, Math.min(ratio, 0.5)),
    };
  }

  const group = candidates[0];
  const isOwnGroup = !!group && source.kind === "panel" && source.nodeId === group.nodeId;
  const aloneInOwnGroup = isOwnGroup && source.kind === "panel" && source.panelCount <= 1;

  // 3. Over a tab strip: insert as a tab at the pointer position. Tab strips
  //    win over the outer-edge band so the top row of tabs stays usable.
  if (group && contains(group.tabBar, point)) {
    if (aloneInOwnGroup) return { ...base, group };
    const index = tabInsertIndex(group.tabs, point.x);
    const markerX =
      group.tabs.length === 0
        ? group.tabBar.left + 2
        : index < group.tabs.length
          ? group.tabs[index].left
          : group.tabs[group.tabs.length - 1].left + group.tabs[group.tabs.length - 1].width;
    return {
      ...base,
      target: { kind: "tabs", nodeId: group.nodeId, index },
      zone: "tabs",
      preview: null,
      group,
      insertMarker: { x: markerX, top: group.tabBar.top, height: group.tabBar.height },
    };
  }

  // 4. Outer edge band of the docked area, unless a window covers the pointer.
  if (!topWindow && offerRoot) {
    const whole: Box = { left: 0, top: 0, width: container.width, height: container.height };
    const near: Array<[DockSide, number]> = [
      ["left", point.x],
      ["right", container.width - point.x],
      ["top", point.y],
      ["bottom", container.height - point.y],
    ];
    const [side, dist] = near.reduce((a, b) => (b[1] < a[1] ? b : a));
    if (dist >= 0 && dist < rootEdge && contains(whole, point)) {
      return {
        ...base,
        target: { kind: "root", side },
        zone: "root",
        preview: sideBox(whole, side, Math.min(ratio, 0.5)),
      };
    }
  }

  if (!group) {
    // 5. An empty docked area takes the panel whole.
    if (!topWindow && !input.hasRoot && point.x >= 0 && point.y >= 0 && point.x < container.width && point.y < container.height) {
      return {
        ...base,
        target: { kind: "root", side: "left" },
        zone: "root",
        preview: { left: 0, top: 0, width: container.width, height: container.height },
      };
    }
    return { ...base, zone: "float" };
  }

  // 6. Over the body: a guide button if the pointer is on one, otherwise
  //    the nearest edge band, otherwise the center.
  const body = bodyOf(group);
  const compass = compassFor(body, input.compassSize ?? 30);
  let zone: "center" | DockSide = "center";
  const button = compass.find((b) => contains(b.rect, point));
  if (button) {
    zone = button.zone;
  } else {
    const fx = (point.x - group.rect.left) / Math.max(1, group.rect.width);
    const fy = (point.y - body.top) / Math.max(1, body.height);
    const bands: Array<[DockSide, number]> = [
      ["left", fx],
      ["right", 1 - fx],
      ["top", fy],
      ["bottom", 1 - fy],
    ];
    const [side, dist] = bands.reduce((a, b) => (b[1] < a[1] ? b : a));
    if (dist < edgeFraction) zone = side;
  }

  // An undirected drop in a panel body should tear the tab out, not
  // silently redock it. Tab strips, guide buttons, and edge snaps still dock.
  if (source.kind === "panel" && !button && (zone === "center" || aloneInOwnGroup)) {
    return { ...base, zone: "float", group, compass };
  }
  if (aloneInOwnGroup) return { ...base, group, compass };

  if (zone === "center") {
    if (isOwnGroup) return { ...base, group, compass };
    return {
      ...base,
      target: { kind: "tabs", nodeId: group.nodeId },
      zone,
      preview: group.rect,
      group,
      compass,
    };
  }
  return {
    ...base,
    target: { kind: "edge", nodeId: group.nodeId, side: zone },
    zone,
    preview: sideBox(group.rect, zone, ratio),
    group,
    compass,
  };
}
