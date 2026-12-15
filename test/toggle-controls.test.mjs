import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {test} from "node:test";
import assert from "node:assert/strict";
import {Switch,ButtonGroup} from "../dist/index.js";

const render=(Component,props)=>renderToStaticMarkup(React.createElement(Component,props));
const options=[{id:"list",label:"List"},{id:"split",label:"Split",disabled:true},{id:"cards",label:"Cards"}];
test("switch makes both states visible without changing its accessible label",()=>{
 for(const checked of [false,true]){
  const html=render(Switch,{label:"Show grid",checked,onCheckedChange(){},disabled:checked,"aria-describedby":"grid-help"});
  assert.ok(html.includes('role="switch" aria-checked="'+checked+'" aria-describedby="grid-help"'));
  assert.match(html,/<span class="di-switch-label">Show grid<\/span>/);
  assert.ok(html.includes('class="di-switch-state" aria-hidden="true">'+(checked?"On":"Off")));
  assert.equal(html.includes(' disabled=""'),checked);
 }
});
test("single group keeps radio semantics without visible radio inputs",()=>{
 const html=render(ButtonGroup,{label:"Layout",options,value:"cards",onValueChange(){}});
 assert.match(html,/role="radiogroup" aria-label="Layout"/);
 assert.match(html,/aria-label="Split" role="radio" aria-checked="false" tabindex="-1" disabled=""/);
 assert.match(html,/aria-label="Cards" role="radio" aria-checked="true" tabindex="0"/);
 assert.equal((html.match(/tabindex="0"/g)||[]).length,1);
 assert.doesNotMatch(html,/<input|di-button-segment-mark/);
});
test("multiple selections use button pressed semantics and retain a disabled selected option",()=>{
 const html=render(ButtonGroup,{label:"Overlays",mode:"multiple",options,value:["list","split"],onValueChange(){}});
 assert.match(html,/role="group" aria-label="Overlays"/);
 assert.match(html,/aria-label="List" aria-pressed="true"/);
 assert.match(html,/aria-label="Split" aria-pressed="true" disabled=""/);
 assert.match(html,/aria-label="Cards" aria-pressed="false"/);
 assert.doesNotMatch(html,/tabindex|role="radio"|<input|di-button-segment-mark/);
});

test("sliding is opt-in and preserves switch semantics",()=>{
 const props={label:"Example",checked:true,onCheckedChange(){}};
 assert.doesNotMatch(render(Switch,props),/data-animation/);
 assert.match(render(Switch,{...props,animation:"slide"}),/data-animation="slide" role="switch" aria-checked="true"/);
});
