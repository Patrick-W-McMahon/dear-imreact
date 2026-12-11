import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {test} from "node:test";
import assert from "node:assert/strict";
import {ContextMenu} from "../dist/ContextMenu.js";

const h=React.createElement;

test("context trigger announces an available menu without rendering one when closed",()=>{
  const html=renderToStaticMarkup(h(ContextMenu,{items:[{id:"pin",label:"Pin",onSelect(){}}]},"Asset"));
  assert.match(html,/tabindex="0"/);
  assert.match(html,/aria-haspopup="menu"/);
  assert.match(html,/aria-expanded="false"/);
  assert.doesNotMatch(html,/role="menu"/);
});

test("an empty context menu leaves its children unwrapped",()=>{
  assert.equal(renderToStaticMarkup(h(ContextMenu,{items:[]},"Asset")),"Asset");
});
