/**
 * Turning stored JSON back into a safe layout.
 *
 * Saved layouts outlive the code that wrote them: panels get renamed or
 * removed, and storage can be edited by hand. `parseLayout` accepts anything
 * and always returns a valid, normalized layout.
 */
import { normalizeLayout } from "./model.js";
import type { DockLayout, FloatingWindow, LayoutNode, PanelId } from "./types.js";

export interface ParseLayoutOptions {
  /** Panels the app knows about. Unknown ids are dropped when given. */
  knownPanels?: Iterable<PanelId>;
}

/** Serialize a layout to a JSON string. */
export function serializeLayout(layout: DockLayout): string {
  return JSON.stringify(layout);
}

/**
 * Read a layout from a JSON string or an already parsed value. Invalid parts
 * are dropped; a value that isn't a layout at all gives an empty layout.
 */
export function parseLayout(input: unknown, options: ParseLayoutOptions = {}): DockLayout {
  let value: unknown = input;
  if (typeof input === "string") {
    try {
      value = JSON.parse(input);
    } catch {
      return { version: 1, root: null, floating: [] };
    }
  }
  const known = options.knownPanels ? new Set(options.knownPanels) : null;
  const usedIds = new Set<string>();
  let counter = 0;
  const freshId = () => {
    let id: string;
    do id = `n${++counter}`;
    while (usedIds.has(id));
    usedIds.add(id);
    return id;
  };
  // Keep valid unique ids; replace missing or duplicate ones afterwards.
  const pending: Array<{ id?: string }> = [];
  const claimId = (raw: unknown, target: { id?: string }) => {
    if (typeof raw === "string" && raw && !raw.startsWith("__") && !usedIds.has(raw)) {
      usedIds.add(raw);
      target.id = raw;
    } else {
      pending.push(target);
    }
  };

  const readNode = (raw: unknown, depth: number): LayoutNode | null => {
    if (!isObject(raw) || depth > 64) return null;
    if (raw.type === "tabs") {
      const panels = Array.isArray(raw.panels)
        ? raw.panels.filter((p): p is string => typeof p === "string" && (!known || known.has(p)))
        : [];
      if (panels.length === 0) return null;
      const node = {
        type: "tabs" as const,
        id: "",
        panels,
        active: typeof raw.active === "string" ? raw.active : panels[0],
      };
      claimId(raw.id, node);
      return node;
    }
    if (raw.type === "split") {
      const direction = raw.direction === "column" ? "column" : "row";
      const rawChildren = Array.isArray(raw.children) ? raw.children : [];
      const rawSizes = Array.isArray(raw.sizes) ? raw.sizes : [];
      const children: LayoutNode[] = [];
      const sizes: number[] = [];
      rawChildren.forEach((c, i) => {
        const n = readNode(c, depth + 1);
        if (!n) return;
        children.push(n);
        const s = rawSizes[i];
        sizes.push(typeof s === "number" ? s : NaN);
      });
      if (children.length === 0) return null;
      const node = { type: "split" as const, id: "", direction, children, sizes } as LayoutNode;
      claimId(raw.id, node);
      return node;
    }
    return null;
  };

  if (!isObject(value)) return { version: 1, root: null, floating: [] };
  const root = readNode(value.root, 0);
  const floating: FloatingWindow[] = [];
  if (Array.isArray(value.floating)) {
    for (const rawWindow of value.floating) {
      if (!isObject(rawWindow)) continue;
      const node = readNode(rawWindow.node, 0);
      if (!node) continue;
      const r = isObject(rawWindow.rect) ? rawWindow.rect : {};
      const w: FloatingWindow = {
        id: "",
        node,
        rect: { x: r.x as number, y: r.y as number, width: r.width as number, height: r.height as number },
      };
      claimId(rawWindow.id, w);
      floating.push(w);
    }
  }
  pending.forEach((t) => (t.id = freshId()));
  return normalizeLayout({ version: 1, root, floating });
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}
