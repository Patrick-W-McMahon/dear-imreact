import {createElement as h} from "react";
import {renderToStaticMarkup as render} from "react-dom/server";
import {test} from "node:test";
import assert from "node:assert/strict";
import {Workspace,stack} from "../dist/index.js";

const panels={
 canvas:{title:"Canvas",content:"Canvas content",headerActions:h("button",{type:"button"},"Zoom canvas")},
 layers:{title:"Layers",content:"Layers content",headerActions:h("button",{type:"button"},"Add layer")},
 notes:{title:"Notes",content:"Notes content"},
};
const view=(props={})=>render(h(Workspace,{layout:stack("main",["canvas","layers","notes"]),onLayoutChange(){},panels,...props}));

test("only the active panel's actions render, outside the tab list",()=>{
 const first=view();
 assert.match(first,/<div class="di-header-actions" role="group" aria-label="Canvas actions"><button type="button">Zoom canvas/);
 assert.doesNotMatch(first,/Add layer/);
 assert.ok(first.indexOf("di-header-actions")>first.indexOf('aria-selected="false"'));
 const second=view({layout:{...stack("main",["canvas","layers","notes"]),active:"layers"}});
 assert.match(second,/aria-label="Layers actions"/);
 assert.doesNotMatch(second,/Zoom canvas/);
});

test("panels without actions and empty action values add no action group",()=>{
 assert.doesNotMatch(view({layout:{...stack("main",["canvas","notes"]),active:"notes"}}),/di-header-actions/);
 for(const headerActions of [null,undefined,false,true,""])
  assert.doesNotMatch(view({panels:{...panels,canvas:{...panels.canvas,headerActions}}}),/di-header-actions/);
});

test("floating panels show their own actions before the dock button",()=>{
 const html=view({allowFloating:true,layout:stack("main",["notes"]),floatingPanels:[{tab:"layers",group:"main",x:10,y:10}]});
 assert.match(html,/class="di-floating-header".*aria-label="Layers actions".*Add layer.*aria-label="Dock Layers"/s);
});

test("locked layouts retain panel actions",()=>{
 const html=view({locked:true,layout:stack("main",["canvas"])});
 assert.match(html,/Zoom canvas/);
 assert.doesNotMatch(html,/data-single-tab-hidden/);
 const plain=view({locked:true,layout:stack("main",["notes"])});
 assert.match(plain,/data-single-tab-hidden="true"/);
 const floating=view({locked:true,allowFloating:true,floatingPanels:[{tab:"layers",group:"main",x:10,y:10}]});
 assert.match(floating,/Add layer/);
 assert.doesNotMatch(floating,/aria-label="Dock Layers"/);
});
