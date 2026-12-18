import {test} from "node:test";
import assert from "node:assert/strict";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {ResponsiveNavigation} from "../dist/index.js";

test("responsive navigation preserves real links, active state, and a single host content region",()=>{
  const html=renderToStaticMarkup(createElement(ResponsiveNavigation,{
    appName:"Studio",activeId:"assets",collapsed:true,
    items:[{id:"assets",label:"Assets",href:"/assets"},{id:"help",label:"Help",href:"/help"}],
  },"Draft editor"));
  assert.match(html,/data-layout="desktop" data-rail="true"/);
  assert.match(html,/aria-label="Expand navigation"/);
  assert.match(html,/<a href="\/assets" title="Assets" aria-current="page">/);
  assert.match(html,/<a href="\/help"/);
  assert.match(html,/aria-label="Workspace content">Draft editor/);
  assert.equal((html.match(/<nav /g)??[]).length,1);
});
