import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {test} from "node:test";
import assert from "node:assert/strict";
import {CollapsiblePanel} from "../dist/index.js";

test("collapsed panels keep their content mounted without exposing it",()=>{
 const html=renderToStaticMarkup(React.createElement(CollapsiblePanel,{title:"Filters",defaultOpen:false,landmark:true},
  React.createElement("input",{type:"checkbox",defaultChecked:true})));
 const id=html.match(/aria-controls="([^"]*)"/)?.[1];
 assert.ok(id);
 assert.ok(html.includes('id="'+id+'" hidden="" role="region"'));
 assert.match(html,/aria-expanded="false"/);
 assert.match(html,/checked=""/);
});
test("controlled visibility, heading level and theme override defaults",()=>{
 const html=renderToStaticMarkup(React.createElement(CollapsiblePanel,
  {title:"Files",open:true,defaultOpen:false,headingLevel:4,theme:{maxBodyHeight:"12rem"}},"Contents"));
 assert.match(html,/<h4 /);
 assert.match(html,/aria-expanded="true"/);
 assert.match(html,/--di-panel-body-max:12rem/);
 assert.doesNotMatch(html,/ hidden=""/);
});
