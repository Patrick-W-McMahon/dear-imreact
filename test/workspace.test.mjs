import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {test} from "node:test";
import assert from "node:assert/strict";
import {Workspace,stack} from "../dist/index.js";
test("renders independently labeled tabs, a live region and an accessible divider",()=>{
 const layout={kind:"split",id:"demo",axis:"horizontal",ratio:.5,first:stack("a",["one","two"]),second:stack("b",["three"])};
 const panels={one:{title:"Editor",content:"Editable"},two:{title:"Preview",content:"Unselected"},three:{title:"Console",content:"Ready"}};
 const markup=renderToStaticMarkup(React.createElement(Workspace,{layout,panels,onLayoutChange(){}}));
 assert.match(markup,/role="separator"/);
 assert.match(markup,/role="status"/);
 assert.match(markup,/aria-selected="false"/);
 assert.match(markup,/Editable/);
 assert.match(markup,/Ready/);
 assert.doesNotMatch(markup,/Unselected/);
 assert.equal((markup.match(/role="tabpanel"/g)||[]).length,2);
});

test("tab corner radius is a per-workspace theme token",()=>{
 const layout=stack("one",["a"]),panels={a:{title:"A",content:"Panel"}};
 const render=tabRadius=>renderToStaticMarkup(React.createElement(Workspace,{layout,panels,onLayoutChange(){},theme:{tabRadius}}));
 assert.match(render("0px"),/--di-tab-radius:0px/);
 assert.match(render("10px"),/--di-tab-radius:10px/);
});

test("diagonal tab skins are optional and decorative",()=>{
 const layout=stack("one",["a"]),panels={a:{title:"A",content:"Panel",closable:true}};
 const html=renderToStaticMarkup(React.createElement(Workspace,{layout,panels,onLayoutChange(){},tabShape:"cut-end"}));
 assert.match(html,/data-shape="cut-end"/);
 assert.match(html,/class="di-tab-skin" aria-hidden="true"/);
 assert.match(html,/aria-label="Close A"/);
});

test("a locked single panel is a named region but a multi-tab stack remains a tab list",()=>{
 const layout={kind:"split",id:"demo",axis:"horizontal",ratio:.5,first:stack("a",["one"]),second:stack("b",["two","three"])};
 const panels={one:{title:"Notes",content:"Editable"},two:{title:"Editor",content:"Editor body"},three:{title:"Preview",content:"Preview body"}};
 const render=extra=>renderToStaticMarkup(React.createElement(Workspace,{layout,panels,locked:true,onLayoutChange(){},...extra}));
 const markup=render({});
 assert.match(markup,/data-single-tab-hidden="true"/);
 assert.match(markup,/role="region"[^>]+aria-label="Notes">Editable/);
 assert.equal((markup.match(/role="tabpanel"/g)||[]).length,1);
 assert.doesNotMatch(render({showSingleTabsWhenLocked:true}),/data-single-tab-hidden|role="region"/);
 assert.doesNotMatch(render({locked:false}),/data-single-tab-hidden|role="region"/);
});
