import { describe, expect, it } from "vitest";
import { compassFor, hitTest, tabInsertIndex, type HitTestInput, type MeasuredGroup } from "../src/docking/hitTest";

// Two docked groups side by side in an 800x600 area, 28px tab bars.
const left: MeasuredGroup = {
  nodeId: "L",
  windowId: null,
  zIndex: 0,
  rect: { left: 0, top: 0, width: 400, height: 600 },
  tabBar: { left: 0, top: 0, width: 400, height: 28 },
  tabs: [
    { left: 0, top: 0, width: 80, height: 28 },
    { left: 80, top: 0, width: 80, height: 28 },
  ],
};
const right: MeasuredGroup = {
  nodeId: "R",
  windowId: null,
  zIndex: 0,
  rect: { left: 400, top: 0, width: 400, height: 600 },
  tabBar: { left: 400, top: 0, width: 400, height: 28 },
  tabs: [{ left: 400, top: 0, width: 90, height: 28 }],
};

const input = (point: { x: number; y: number }, extra: Partial<HitTestInput> = {}): HitTestInput => ({
  point,
  container: { width: 800, height: 600 },
  groups: [left, right],
  windows: [],
  hasRoot: true,
  source: { kind: "panel", nodeId: "L", panelCount: 2 },
  ...extra,
});

describe("hitTest", () => {
  it("inserts into a tab bar at the pointer", () => {
    const r = hitTest(input({ x: 500, y: 10 }));
    expect(r.target).toEqual({ kind: "tabs", nodeId: "R", index: 1 });
    expect(r.insertMarker?.x).toBe(490);
    expect(hitTest(input({ x: 420, y: 10 })).target).toEqual({ kind: "tabs", nodeId: "R", index: 0 });
  });

  it("reorders inside the own group when it has other tabs", () => {
    expect(hitTest(input({ x: 150, y: 10 })).target).toEqual({ kind: "tabs", nodeId: "L", index: 2 });
  });

  it("does nothing over the own group when the panel is alone", () => {
    const src = { source: { kind: "panel" as const, nodeId: "R", panelCount: 1 } };
    expect(hitTest(input({ x: 500, y: 10 }, src)).target).toBeNull();
    expect(hitTest(input({ x: 600, y: 300 }, src)).target).toBeNull();
    expect(hitTest(input({ x: 420 + 40, y: 300 }, src)).target).toBeNull();
  });

  it("uses edge bands of a group body", () => {
    expect(hitTest(input({ x: 440, y: 300 })).target).toEqual({ kind: "edge", nodeId: "R", side: "left" });
    expect(hitTest(input({ x: 760, y: 300 })).target).toEqual({ kind: "edge", nodeId: "R", side: "right" });
    expect(hitTest(input({ x: 560, y: 60 })).target).toEqual({ kind: "edge", nodeId: "R", side: "top" });
    expect(hitTest(input({ x: 560, y: 560 })).target).toEqual({ kind: "edge", nodeId: "R", side: "bottom" });
  });

  it("targets the center as tabs", () => {
    const r = hitTest(input({ x: 600, y: 200 }));
    expect(r.target).toEqual({ kind: "tabs", nodeId: "R" });
    expect(r.preview).toEqual(right.rect);
  });

  it("guide buttons win over bands", () => {
    const body = { left: 400, top: 28, width: 400, height: 572 };
    const leftButton = compassFor(body).find((b) => b.zone === "left")!.rect;
    const r = hitTest(input({ x: leftButton.left + 5, y: leftButton.top + 5 }));
    expect(r.target).toEqual({ kind: "edge", nodeId: "R", side: "left" });
    expect(r.preview).toEqual({ left: 400, top: 0, width: 200, height: 600 });
  });

  it("docks along the outer edge of the area", () => {
    const r = hitTest(input({ x: 795, y: 300 }));
    expect(r.target).toEqual({ kind: "root", side: "right" });
    expect(r.preview).toEqual({ left: 400, top: 0, width: 400, height: 600 });
  });

  it("skips outer edges when dragging the root itself", () => {
    const r = hitTest(
      input({ x: 795, y: 300 }, { source: { kind: "node", nodeId: "root", windowId: null, isRoot: true }, excludeGroups: new Set(["L", "R"]) }),
    );
    expect(r.target).toBeNull();
    expect(r.zone).toBe("float");
  });

  it("only targets the top-most floating window under the pointer", () => {
    const winGroup: MeasuredGroup = {
      nodeId: "W",
      windowId: "win",
      zIndex: 1,
      rect: { left: 500, top: 100, width: 200, height: 200 },
      tabBar: { left: 500, top: 100, width: 200, height: 28 },
      tabs: [{ left: 500, top: 100, width: 60, height: 28 }],
    };
    const r = hitTest(
      input({ x: 600, y: 200 }, { groups: [left, right, winGroup], windows: [{ id: "win", zIndex: 1, rect: winGroup.rect }] }),
    );
    expect(r.target).toEqual({ kind: "tabs", nodeId: "W" });
    // The window being dragged is ignored, so the docked group shows through.
    const r2 = hitTest(
      input(
        { x: 600, y: 200 },
        { groups: [left, right, winGroup], windows: [{ id: "win", zIndex: 1, rect: winGroup.rect }], excludeWindow: "win", excludeGroups: new Set(["W"]) },
      ),
    );
    expect(r2.target).toEqual({ kind: "tabs", nodeId: "R" });
  });

  it("fills an empty area", () => {
    const r = hitTest(input({ x: 300, y: 300 }, { groups: [], hasRoot: false }));
    expect(r.target).toEqual({ kind: "root", side: "left" });
  });

  it("floats outside every group", () => {
    const r = hitTest(input({ x: 900, y: 300 }));
    expect(r.target).toBeNull();
    expect(r.zone).toBe("float");
  });

  it("computes tab insertion indexes", () => {
    expect(tabInsertIndex(left.tabs, 10)).toBe(0);
    expect(tabInsertIndex(left.tabs, 50)).toBe(1);
    expect(tabInsertIndex(left.tabs, 300)).toBe(2);
  });
});

describe("outer guide buttons", () => {
  it("dock across the whole area, even above a tab bar", () => {
    // Top button sits at x 385..415, y 8..38: over the tab bars.
    const r = hitTest(input({ x: 400, y: 20 }));
    expect(r.target).toEqual({ kind: "root", side: "top" });
    expect(r.preview).toEqual({ left: 0, top: 0, width: 800, height: 300 });
    expect(r.rootCompass).toHaveLength(4);
  });

  it("are hidden when the area is empty", () => {
    expect(hitTest(input({ x: 300, y: 300 }, { groups: [], hasRoot: false })).rootCompass).toEqual([]);
  });
});
