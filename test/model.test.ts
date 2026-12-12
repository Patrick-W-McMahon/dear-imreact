import { describe, expect, it } from "vitest";
import {
  activatePanel,
  addPanel,
  clampFloatingRect,
  column,
  createLayout,
  findPanel,
  getPanelIds,
  moveFloating,
  moveNode,
  movePanel,
  normalizeLayout,
  removePanel,
  resizeSizes,
  row,
  setSplitSizes,
  tabs,
} from "../src";
import type { DockLayout, LayoutNode, SplitNode, TabsNode } from "../src";

/** Checks every invariant a normalized layout must keep. */
function expectValid(layout: DockLayout) {
  const seenPanels = new Set<string>();
  const seenIds = new Set<string>();
  const walk = (n: LayoutNode, parentDir?: string) => {
    expect(seenIds.has(n.id), `duplicate node id ${n.id}`).toBe(false);
    seenIds.add(n.id);
    expect(n.id.startsWith("__")).toBe(false);
    if (n.type === "tabs") {
      expect(n.panels.length).toBeGreaterThan(0);
      expect(n.panels).toContain(n.active);
      n.panels.forEach((p) => {
        expect(seenPanels.has(p), `duplicate panel ${p}`).toBe(false);
        seenPanels.add(p);
      });
    } else {
      expect(n.children.length).toBeGreaterThanOrEqual(2);
      expect(n.sizes.length).toBe(n.children.length);
      expect(n.sizes.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 6);
      n.sizes.forEach((s) => expect(s).toBeGreaterThan(0));
      expect(n.direction).not.toBe(parentDir);
      n.children.forEach((c) => walk(c, n.direction));
    }
  };
  if (layout.root) walk(layout.root);
  layout.floating.forEach((w) => {
    expect(seenIds.has(w.id)).toBe(false);
    seenIds.add(w.id);
    walk(w.node);
  });
}

const base = () =>
  createLayout(row([tabs(["files"]), column([tabs(["editor", "preview"]), tabs(["console"])], [0.7, 0.3])], [0.25, 0.75]));

describe("createLayout", () => {
  it("builds a normalized layout with deterministic ids", () => {
    const a = base();
    const b = base();
    expect(a).toEqual(b);
    expectValid(a);
    expect(getPanelIds(a)).toEqual(["files", "editor", "preview", "console"]);
  });

  it("flattens nested splits of the same direction and fixes sizes", () => {
    const l = createLayout(row([tabs(["a"]), row([tabs(["b"]), tabs(["c"])])], [1, 1]));
    const root = l.root as SplitNode;
    expect(root.children).toHaveLength(3);
    expect(root.sizes[0]).toBeCloseTo(0.5);
    expect(root.sizes[1]).toBeCloseTo(0.25);
    expectValid(l);
  });

  it("drops empty groups and duplicate panels", () => {
    const l = createLayout(row([tabs([]), tabs(["a", "a"]), tabs(["a", "b"])]));
    expectValid(l);
    expect(getPanelIds(l)).toEqual(["a", "b"]);
  });
});

describe("removePanel", () => {
  it("activates the neighbouring tab", () => {
    let l = base();
    l = activatePanel(l, "editor");
    l = removePanel(l, "editor");
    expect(findPanel(l, "preview")!.node.active).toBe("preview");
    expectValid(l);
  });

  it("collapses splits that end up with one child", () => {
    let l = removePanel(base(), "console");
    const root = l.root as SplitNode;
    expect(root.children[1].type).toBe("tabs");
    l = removePanel(l, "files");
    expect(l.root?.type).toBe("tabs");
    expectValid(l);
  });

  it("removes a floating window when its last panel closes", () => {
    let l = movePanel(base(), "console", { kind: "float", rect: { x: 10, y: 10, width: 300, height: 200 } });
    expect(l.floating).toHaveLength(1);
    l = removePanel(l, "console");
    expect(l.floating).toHaveLength(0);
  });

  it("returns the same object when the panel is missing", () => {
    const l = base();
    expect(removePanel(l, "nope")).toBe(l);
  });
});

describe("movePanel", () => {
  it("reorders tabs inside a group", () => {
    const l = createLayout(tabs(["a", "b", "c"]));
    const id = l.root!.id;
    expect((movePanel(l, "a", { kind: "tabs", nodeId: id, index: 3 }).root as TabsNode).panels).toEqual(["b", "c", "a"]);
    expect((movePanel(l, "c", { kind: "tabs", nodeId: id, index: 0 }).root as TabsNode).panels).toEqual(["c", "a", "b"]);
    expect((movePanel(l, "b", { kind: "tabs", nodeId: id, index: 1 }).root as TabsNode).active).toBe("b");
  });

  it("moves a tab into another group at an index", () => {
    const l = base();
    const editorGroup = findPanel(l, "editor")!.node.id;
    const next = movePanel(l, "files", { kind: "tabs", nodeId: editorGroup, index: 1 });
    expect(findPanel(next, "files")!.node.panels).toEqual(["editor", "files", "preview"]);
    expect(findPanel(next, "files")!.node.active).toBe("files");
    expectValid(next);
  });

  it("splits a group on each side", () => {
    for (const side of ["left", "right", "top", "bottom"] as const) {
      const l = base();
      const target = findPanel(l, "console")!.node.id;
      const next = movePanel(l, "preview", { kind: "edge", nodeId: target, side });
      expectValid(next);
      const loc = findPanel(next, "preview")!;
      expect(loc.node.panels).toEqual(["preview"]);
    }
  });

  it("flattens into a parent split of the same direction with the right sizes", () => {
    const l = createLayout(row([tabs(["a"]), tabs(["b"])], [0.5, 0.5]));
    const bGroup = findPanel(l, "b")!.node.id;
    const next = movePanel(l, "a", { kind: "edge", nodeId: bGroup, side: "right" });
    // a left the row, so b is alone; splitting b gives a row [b, a].
    const root = next.root as SplitNode;
    expect(root.direction).toBe("row");
    expect(root.children.map((c) => (c as TabsNode).panels[0])).toEqual(["b", "a"]);
    expectValid(next);
  });

  it("ignores splitting a group the panel is alone in", () => {
    const l = base();
    const own = findPanel(l, "files")!.node.id;
    expect(movePanel(l, "files", { kind: "edge", nodeId: own, side: "left" })).toBe(l);
  });

  it("docks to the outer edge of the whole area", () => {
    const next = movePanel(base(), "console", { kind: "root", side: "bottom" }, { ratio: 0.3 });
    const root = next.root as SplitNode;
    expect(root.direction).toBe("column");
    expect((root.children[1] as TabsNode).panels).toEqual(["console"]);
    expect(root.sizes[1]).toBeCloseTo(0.3);
    expectValid(next);
  });

  it("floats and re-docks a panel", () => {
    let l = movePanel(base(), "preview", { kind: "float", rect: { x: 40, y: 40, width: 300, height: 200 } });
    expect(l.floating[0].node).toMatchObject({ type: "tabs", panels: ["preview"] });
    const target = findPanel(l, "files")!.node.id;
    l = movePanel(l, "preview", { kind: "tabs", nodeId: target });
    expect(l.floating).toHaveLength(0);
    expect(findPanel(l, "preview")!.node.panels).toEqual(["files", "preview"]);
    expectValid(l);
  });

  it("moves a lone floating panel instead of making a new window", () => {
    const l = movePanel(base(), "preview", { kind: "float", rect: { x: 40, y: 40, width: 300, height: 200 } });
    const next = movePanel(l, "preview", { kind: "float", rect: { x: 90, y: 50, width: 300, height: 200 } });
    expect(next.floating).toHaveLength(1);
    expect(next.floating[0].id).toBe(l.floating[0].id);
    expect(next.floating[0].rect.x).toBe(90);
  });

  it("never loses or duplicates panels across many random moves", () => {
    let seed = 42;
    const rand = (n: number) => {
      seed = (seed * 1103515245 + 12345) % 2 ** 31;
      return seed % n;
    };
    let l = base();
    const ids = ["files", "editor", "preview", "console"];
    const sides = ["left", "right", "top", "bottom"] as const;
    for (let i = 0; i < 500; i++) {
      const panel = ids[rand(ids.length)];
      const groups: string[] = [];
      const walk = (n: LayoutNode) => (n.type === "tabs" ? groups.push(n.id) : n.children.forEach(walk));
      if (l.root) walk(l.root);
      l.floating.forEach((w) => walk(w.node));
      const g = groups[rand(groups.length)];
      const kind = rand(4);
      const target =
        kind === 0
          ? ({ kind: "tabs", nodeId: g, index: rand(4) } as const)
          : kind === 1
            ? ({ kind: "edge", nodeId: g, side: sides[rand(4)] } as const)
            : kind === 2
              ? ({ kind: "root", side: sides[rand(4)] } as const)
              : ({ kind: "float", rect: { x: rand(500), y: rand(400), width: 300, height: 200 } } as const);
      l = movePanel(l, panel, target);
      expectValid(l);
      expect(getPanelIds(l).sort()).toEqual([...ids].sort());
    }
  });
});

describe("moveNode", () => {
  it("moves a whole tab group", () => {
    const l = base();
    const group = findPanel(l, "editor")!.node.id;
    const files = findPanel(l, "files")!.node.id;
    const next = moveNode(l, group, { kind: "tabs", nodeId: files });
    expect(findPanel(next, "files")!.node.panels).toEqual(["files", "editor", "preview"]);
    expectValid(next);
  });

  it("ignores dropping a node into itself", () => {
    const l = base();
    const root = l.root!.id;
    const inner = findPanel(l, "console")!.node.id;
    expect(moveNode(l, root, { kind: "edge", nodeId: inner, side: "left" })).toBe(l);
  });

  it("docks a floating window holding a split", () => {
    let l = base();
    l = movePanel(l, "console", { kind: "float", rect: { x: 0, y: 0, width: 300, height: 200 } });
    const win = l.floating[0];
    l = movePanel(l, "preview", { kind: "edge", nodeId: win.node.id, side: "bottom" });
    const winNode = l.floating[0].node;
    expect(winNode.type).toBe("split");
    l = moveNode(l, winNode.id, { kind: "root", side: "right" });
    expect(l.floating).toHaveLength(0);
    expect(getPanelIds(l).sort()).toEqual(["console", "editor", "files", "preview"]);
    expectValid(l);
  });
});

describe("addPanel", () => {
  it("adds to the first group, or becomes the root", () => {
    let l = createLayout(null);
    l = addPanel(l, "a");
    expect(l.root).toMatchObject({ type: "tabs", panels: ["a"] });
    l = addPanel(l, "b");
    expect(l.root).toMatchObject({ type: "tabs", panels: ["a", "b"], active: "b" });
    expectValid(l);
  });

  it("activates a panel that is already open", () => {
    const l = createLayout(tabs(["a", "b"]));
    expect((addPanel(l, "a").root as TabsNode).active).toBe("a");
  });
});

describe("sizes", () => {
  it("resizes only the two neighbours and respects the minimum", () => {
    const s = resizeSizes([0.25, 0.25, 0.5], 0, 100, 1000, 40);
    expect(s[0]).toBeCloseTo(0.35);
    expect(s[1]).toBeCloseTo(0.15);
    expect(s[2]).toBe(0.5);
    const clamped = resizeSizes([0.25, 0.25, 0.5], 0, 1000, 1000, 40);
    expect(clamped[1] * 1000).toBeCloseTo(40);
  });

  it("setSplitSizes normalizes", () => {
    const l = base();
    const next = setSplitSizes(l, l.root!.id, [1, 3]);
    expect((next.root as SplitNode).sizes).toEqual([0.25, 0.75]);
    expect(setSplitSizes(l, l.root!.id, [1])).toBe(l);
  });
});

describe("floating", () => {
  it("clamps windows so they stay reachable", () => {
    const r = clampFloatingRect({ x: -900, y: -50, width: 300, height: 200 }, { width: 800, height: 600 });
    expect(r.x).toBe(48 - 300);
    expect(r.y).toBe(0);
    const r2 = clampFloatingRect({ x: 2000, y: 2000, width: 300, height: 200 }, { width: 800, height: 600 });
    expect(r2.x).toBe(800 - 48);
    expect(r2.y).toBe(600 - 28);
  });

  it("enforces minimum window sizes", () => {
    const l = movePanel(base(), "files", { kind: "float", rect: { x: 0, y: 0, width: 300, height: 200 } });
    const next = moveFloating(l, l.floating[0].id, { x: 0, y: 0, width: 5, height: 5 });
    expect(next.floating[0].rect.width).toBeGreaterThanOrEqual(120);
    expect(next.floating[0].rect.height).toBeGreaterThanOrEqual(80);
  });

  it("raises a window when one of its panels is activated", () => {
    let l = base();
    l = movePanel(l, "files", { kind: "float", rect: { x: 0, y: 0, width: 300, height: 200 } });
    l = movePanel(l, "console", { kind: "float", rect: { x: 50, y: 50, width: 300, height: 200 } });
    expect(l.floating[1].node).toMatchObject({ panels: ["console"] });
    l = activatePanel(l, "files");
    expect(l.floating[1].node).toMatchObject({ panels: ["files"] });
  });
});

describe("normalizeLayout", () => {
  it("is idempotent", () => {
    const l = base();
    expect(normalizeLayout(l)).toBe(l);
  });
});
