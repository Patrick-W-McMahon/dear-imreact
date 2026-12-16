import assert from "node:assert/strict";
import {test} from "node:test";
import {createElement} from "react";
import {renderToString} from "react-dom/server";
import {Workspace} from "dear-imreact";
import {DockArea, createLayout, findPanel, getPanelIds, movePanel, parseLayout, row, serializeLayout, tabs} from "dear-imreact/docking";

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
