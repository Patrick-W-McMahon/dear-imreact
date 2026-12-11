import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {test} from "node:test";
import assert from "node:assert/strict";
import {MenuBar} from "../dist/MenuBar.js";
import {Ribbon} from "../dist/Ribbon.js";

const h = React.createElement;
const action = () => {};

test("menu bar renders linked popup roles, a single tab stop, and true toggle state", () => {
  const html = renderToStaticMarkup(h(MenuBar, {label:"Editor", sections:[
    {id:"file",label:"File",items:[
      {id:"new",label:"New",onAction:action},
      {id:"line",kind:"separator"},
      {id:"save",label:"Save",onAction:action,disabled:true,shortcut:"Ctrl+S"}
    ]},
    {id:"view",label:"View",items:[{id:"grid",label:"Grid",onAction:action,checked:true}]},
  ]}));
  assert.match(html,/role="menubar" aria-label="Editor"/);
  assert.equal((html.match(/tabindex="0"/g) ?? []).length,1);
  assert.match(html,/aria-haspopup="menu" aria-expanded="false" aria-controls=/);
  assert.match(html,/role="menu" aria-labelledby="[^"]+" hidden=""/);
  assert.match(html,/role="separator"/);
  assert.match(html,/role="menuitemcheckbox" tabindex="-1" aria-checked="true"/);
  assert.match(html,/aria-disabled="true"/);
  assert.match(html,/<kbd>Ctrl\+S<\/kbd>/);
});

test("ribbon selects its initial tab and uses native commands and named groups", () => {
  const html = renderToStaticMarkup(h(Ribbon, {defaultTab:"insert",tabs:[
    {id:"home",label:"Home",groups:[{id:"paste",label:"Clipboard",commands:[{id:"paste",label:"Paste",onAction:action}]}]},
    {id:"insert",label:"Insert",groups:[{id:"media",label:"Objects",commands:[
      {id:"table",label:"Table",icon:"▦",onAction:action,pressed:false},
      {id:"image",label:"Image",onAction:action,disabled:true}
    ]}]}
  ]}));
  assert.match(html,/role="tablist"/);
  assert.match(html,/role="tab" aria-selected="true" aria-controls="[^"]+" tabindex="0">Insert/);
  assert.match(html,/role="tabpanel" aria-labelledby="[^"]+" class="di-ribbon-panel" hidden=""/);
  assert.match(html,/role="group" aria-label="Objects"/);
  assert.match(html,/<button type="button" class="di-ribbon-command" aria-pressed="false"/);
  assert.match(html,/<button type="button" class="di-ribbon-command" disabled=""/);
});
