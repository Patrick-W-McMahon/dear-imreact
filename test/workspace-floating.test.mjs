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

test("a floating tab docks at any edge without replacing existing tabs", () => {
  const base = stack("main", ["canvas"]);
  for (const [edge, axis, side] of [
    ["left","horizontal","first"],["right","horizontal","second"],
    ["top","vertical","first"],["bottom","vertical","second"],
  ]) {
    const restored = restoreTab(base,"main","inspector",edge,"floated");
    assert.equal(restored.kind,"split");
    assert.equal(restored.axis,axis);
    assert.deepEqual(restored[side].tabs,["inspector"]);
    assert.equal(restored[side==="first"?"second":"first"],base);
    assert.equal(restoreTab(restored,"main","inspector",edge,"other"),restored);
  }
  assert.equal(restoreTab(base,"missing","inspector","left","floated"),base);
  assert.equal(restoreTab(base,"main","inspector","left","main"),base);
});

test("tear-off hides the Float button but retains the keyboard route", () => {
  const html=renderToStaticMarkup(createElement(Workspace,{
    layout:stack("main",["canvas"]),onLayoutChange(){},
    allowFloating:true,floatOnDrop:true,panels:{canvas:{title:"Canvas",content:"Content"}},
  }));
  assert.doesNotMatch(html,/aria-label="Float Canvas"/);
  assert.match(html,/aria-keyshortcuts="Alt\+Shift\+F"/);
});