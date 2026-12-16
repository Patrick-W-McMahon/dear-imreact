import assert from "node:assert/strict";
import {test} from "node:test";
import {createElement} from "react";
import {renderToString} from "react-dom/server";
import {Workspace} from "dear-imreact";
import {DockArea, createLayout, findPanel, getPanelIds, hitTest, movePanel, parseLayout, row, serializeLayout, tabs} from "dear-imreact/docking";

test("DockArea is opt-in and the original Workspace API is still available", () => {
  assert.ok(Workspace);
  const layout = createLayout(row([tabs(["editor"]), tabs(["preview"])]));
  const html = renderToString(createElement(DockArea, {
    panels: {editor: {title: "Editor"}, preview: {title: "Preview"}}, defaultLayout: layout,
  }));
  assert.match(html, /aria-label="Dockable panels"/);
  assert.match(html, /role="tab"/);
  assert.match(html, /Editor/);
  assert.match(html, /Preview/);
});

test("DockArea moving and restoring panels preserves the registry and filters stale panel ids", () => {
  const layout = createLayout(row([tabs(["editor", "retired"]), tabs(["preview"])]));
  const floating = movePanel(layout, "preview", {kind: "float", rect: {x: 20, y: 30, width: 240, height: 180}});
  assert.equal(floating.floating.length, 1);
  const restored = parseLayout(serializeLayout(floating), {knownPanels: ["editor", "preview"]});
  assert.deepEqual(getPanelIds(restored).sort(), ["editor", "preview"]);
  assert.ok(findPanel(restored, "preview"));
  assert.deepEqual(restored.floating[0].rect, floating.floating[0].rect);
  assert.deepEqual(getPanelIds(parseLayout("not json")), []);
});

test("DockArea floats tabs over free panel space but docks on guides and tab strips", () => {
  const rect = {left: 40, top: 40, width: 400, height: 360};
  const tabBar = {...rect, height: 32};
  const group = {nodeId: "group", rect, tabBar, tabs: [], windowId: null, zIndex: 0};
  const base = {
    container: {width: 720, height: 520}, groups: [group], windows: [], hasRoot: true,
    source: {kind: "panel", nodeId: "group", panelCount: 2},
  };
  const space = {x: 190, y: 170};
  assert.equal(hitTest({...base, point: space}).zone, "float");
  assert.equal(hitTest({...base, point: space, source: {...base.source, panelCount: 1}}).zone, "float");
  const other = {...base, source: {...base.source, nodeId: "other"}};
  assert.equal(hitTest({...other, point: space}).zone, "float");
  assert.deepEqual(hitTest({...other, point: {x: 240, y: 236}}).target, {kind: "tabs", nodeId: "group"});
  assert.equal(hitTest({...base, point: {x: 190, y: 55}}).target.kind, "tabs");
  assert.equal(hitTest({...other, point: {x: 50, y: 135}}).target.kind, "edge");
  assert.equal(hitTest({...base, point: {x: 760, y: 300}}).zone, "float");
});
