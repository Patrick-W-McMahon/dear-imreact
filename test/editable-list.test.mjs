import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {test} from "node:test";
import assert from "node:assert/strict";
import {EditableList} from "../dist/EditableList.js";

const items = [{id: "a", name: "Alpha"}, {id: "b", name: "Beta"}];
const render = (props = {}) => renderToStaticMarkup(React.createElement(EditableList, {
  label: "Layers",
  getItemId: item => item.id,
  renderItem: item => item.name,
  items,
  ...props,
}));

test("renders a named list with stable controlled selection and accessible actions", () => {
  const html = render({selectedId: "b", onAdd() {}, onRemove() {}});
  const id = html.match(/aria-labelledby="([^"]+)"/)?.[1];
  assert.ok(id);
  assert.ok(html.includes('id="' + id + '">Layers'));
  assert.ok(html.includes('<ul class="di-editable-list__items" aria-labelledby="' + id + '">'));
  assert.match(html, /aria-pressed="false">Alpha/);
  assert.match(html, /aria-pressed="true">Beta/);
  assert.match(html, /aria-label="Add item"/);
  assert.match(html, /aria-label="Remove selected item"/);
  assert.doesNotMatch(html, /disabled/);
});

test("disables removal when there is no valid selection and announces an empty list", () => {
  const html = render({items: [], selectedId: "missing", onRemove() {}, emptyText: "No layers"});
  assert.match(html, /role="status">No layers/);
  assert.match(html, /aria-label="Remove selected item"[^>]*disabled/);
  assert.doesNotMatch(html, /aria-label="Add item"/);
});

test("the default footer and compact tabbed controls are separately selectable",()=>{
 assert.match(render({onAdd(){}}),/data-variant="default"/);
 assert.match(render({variant:"tabbed",onAdd(){}}),/data-variant="tabbed"/);
});

test("header variant includes visible labels next to the icons",()=>{
 const html=render({variant:"header",onAdd(){},onRemove(){}});
 assert.match(html,/data-variant="header"/);
 assert.match(html,/<span>Add<\/span>/);
 assert.match(html,/<span>Remove<\/span>/);
});

test("optional collapse exposes an accessible button and a hidden body",()=>{
 const html=render({collapsible:true,defaultOpen:false,onAdd(){}});
 const target=html.match(/aria-expanded="false" aria-controls="([^"]+)"/)?.[1];
 assert.ok(target);
 assert.ok(html.includes('id="'+target+'" hidden'));
 assert.doesNotMatch(html,/aria-label="Add item"/);
});

test("the tray join is square by default and its curves are decorative",()=>{
 const props={variant:"tabbed",onAdd(){},onRemove(){}};
 assert.match(render(props),/data-tray-join="square"/);
 const curved=render({...props,trayJoin:"curved"});
 assert.match(curved,/data-tray-join="curved"/);
 assert.equal((curved.match(/<svg aria-hidden="true" focusable="false"/g)||[]).length,2);
});
