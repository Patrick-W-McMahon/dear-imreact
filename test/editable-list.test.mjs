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
