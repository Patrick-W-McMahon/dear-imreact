import { describe, expect, it } from "vitest";
import { createLayout, getPanelIds, parseLayout, row, serializeLayout, tabs } from "../src";

describe("parseLayout", () => {
  it("round-trips a layout", () => {
    const l = createLayout(row([tabs(["a"]), tabs(["b", "c"], { active: "c" })]), [
      { node: tabs(["d"]), rect: { x: 10, y: 20, width: 300, height: 200 } },
    ]);
    expect(parseLayout(serializeLayout(l))).toEqual(l);
  });

  it("drops unknown panels and repairs what is left", () => {
    const l = createLayout(row([tabs(["a"]), tabs(["old", "b"])]));
    const parsed = parseLayout(serializeLayout(l), { knownPanels: ["a", "b"] });
    expect(getPanelIds(parsed)).toEqual(["a", "b"]);
  });

  it("survives garbage", () => {
    for (const junk of ["", "{", "null", "42", "[]", '{"root":{"type":"split","children":[{}]}}', { root: "x" }]) {
      const parsed = parseLayout(junk);
      expect(parsed.root).toBeNull();
      expect(parsed.floating).toEqual([]);
    }
  });

  it("replaces duplicate and missing node ids", () => {
    const raw = {
      version: 1,
      root: {
        type: "split",
        id: "x",
        direction: "row",
        children: [
          { type: "tabs", id: "x", panels: ["a"], active: "a" },
          { type: "tabs", panels: ["b"], active: "zzz" },
        ],
        sizes: [1, "bad"],
      },
      floating: [{ id: "w", node: { type: "tabs", id: "w", panels: ["c"] }, rect: { x: "no" } }],
    };
    const l = parseLayout(raw);
    const ids = new Set<string>();
    const collect = (n: any) => {
      expect(ids.has(n.id)).toBe(false);
      ids.add(n.id);
      if (n.type === "split") n.children.forEach(collect);
    };
    collect(l.root);
    l.floating.forEach((w) => {
      expect(ids.has(w.id)).toBe(false);
      ids.add(w.id);
      collect(w.node);
    });
    expect(l.floating[0].rect.width).toBeGreaterThan(0);
    expect(getPanelIds(l)).toEqual(["a", "b", "c"]);
  });
});
