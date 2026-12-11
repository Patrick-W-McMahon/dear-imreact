import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {test} from "node:test";
import assert from "node:assert/strict";
import {Workspace, closeTab, restoreTab, stack} from "../dist/index.js";

test("re-docking restores a floated tab without duplicating it", () => {
  const initial = stack("main", ["canvas", "inspector"]);
  const docked = closeTab(initial, "main", "inspector");
  const restored = restoreTab(docked, "main", "inspector");
  assert.deepEqual(restored.tabs, initial.tabs);
  assert.equal(restored.active, "inspector");
  assert.equal(restoreTab(restored, "main", "inspector"), restored);
  assert.deepEqual(restoreTab(docked, "missing", "inspector").tabs, initial.tabs);
});

test("floating controls are opt-in and expose a named dock action", () => {
  const common = {layout:stack("main",["canvas"]),onLayoutChange(){},
    panels:{canvas:{title:"Canvas",content:"Content"},notes:{title:"Notes",content:"Draft"}},
    floatingPanels:[{tab:"notes",group:"main",x:20,y:52}],onFloatingPanelsChange(){}};
  assert.doesNotMatch(renderToStaticMarkup(createElement(Workspace,common)), /di-floating-panel/);
  const html = renderToStaticMarkup(createElement(Workspace,{...common,allowFloating:true}));
  assert.match(html,/aria-label="Float Canvas"/);
  assert.match(html,/aria-label="Dock Notes"/);
  assert.match(html,/di-floating-content">Draft/);
});
