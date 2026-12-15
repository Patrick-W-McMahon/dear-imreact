import {test} from "node:test";
import assert from "node:assert/strict";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {SearchablePalette, filterSearchablePalette} from "../dist/index.js";

const groups = [
  {id:"data", label:"Dáta", items:[
    {id:"chart", label:"Line Chart", description:"Monthly totals", keywords:["trend","history"]},
    {id:"locked", label:"Locked Chart", disabled:true}
  ]},
  {id:"edit", label:"Édit", items:[{id:"format", label:"Format Draft", keywords:["indent"]}]}
];
const search = query => filterSearchablePalette(groups, query).map(group => [group.id,group.items.map(item => item.id)]);
const render = extra => renderToStaticMarkup(React.createElement(SearchablePalette, {
  label:"Find an item", groups, onActivate: () => assert.fail("SSR must not activate the host"), ...extra
}));

test("searches all terms across labels, descriptions, keywords and group titles", () => {
  assert.deepEqual(search(" DATA   MÓNTHLY trend "), [["data",["chart"]]]);
  assert.deepEqual(search("ediT indenT"), [["edit",["format"]]]);
  assert.deepEqual(search("chart draft"), []);
  assert.deepEqual(search("history"), [["data",["chart"]]]);
});
test("preserves order, omits empty groups and retains disabled matches", () => {
  assert.deepEqual(search(""), [["data",["chart","locked"]],["edit",["format"]]]);
  assert.deepEqual(search("locked"), [["data",["locked"]]]);
  assert.deepEqual(search("data"), [["data",["chart","locked"]]]);
});
test("renders a named combobox, scoped live count, groups and active option", () => {
  let count;
  const html = render({formatResultCount(n){count=n;return `Total: ${n}`;}});
  assert.equal(count,3);
  assert.match(html,/role="combobox"[^>]*aria-label="Find an item"[^>]*aria-controls=/);
  const [, active] = html.match(/aria-activedescendant="([^"]+)"/);
  assert.ok(html.includes(`id="${active}" role="option" aria-selected="true"`));
  assert.match(html,/role="group" aria-labelledby=/);
  assert.match(html,/role="status"[^>]*>Total: 3/);
  assert.match(html,/role="option" aria-disabled="true" aria-selected="false"/);
});
test("has no active option when all items are disabled or list is empty", () => {
  const disabled = render({groups:[{id:"x",items:[{id:"x",label:"Off",disabled:true}]}]});
  const empty = render({groups:[],emptyMessage:"Nothing found"});
  assert.doesNotMatch(disabled,/aria-activedescendant/);
  assert.doesNotMatch(empty,/aria-activedescendant|role="option"/);
  assert.match(empty,/role="status"[^>]*>Nothing found/);
});
test("renders host labels as text even when the label contains markup", () => {
  const html = render({groups:[{id:"x",items:[{id:"x",label:"<b>Text</b>"}]}]});
  assert.match(html,/&lt;b&gt;Text&lt;\/b&gt;/);
  assert.doesNotMatch(html,/<b>Text<\/b>/);
});
