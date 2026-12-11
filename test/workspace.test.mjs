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
