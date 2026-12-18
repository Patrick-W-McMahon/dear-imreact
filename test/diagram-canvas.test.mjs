import {test} from "node:test";
import assert from "node:assert/strict";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {DiagramCanvas} from "../dist/index.js";

const nodes=[{id:"idle",label:"Idle",detail:"Default",x:30,y:30},{id:"walk",label:"Walk",x:270,y:44}];
const render=(props)=>renderToStaticMarkup(createElement(DiagramCanvas,{label:"States",nodes,edges:[],...props}));
test("controlled nodes are native buttons with labels, selection and movement instructions",()=>{
 const html=render({selectedId:"idle",onMove(){}});
 assert.match(html,/<section aria-label="States"/);
 assert.match(html,/<button type="button" aria-label="Idle"[^>]*aria-pressed="true"/);
 assert.match(html,/<button type="button" aria-label="Walk"[^>]*aria-pressed="false"/);
 assert.match(html,/Hold Shift for larger steps/);
});

test("directed SVG paths have a textual alternative and orphan edges are omitted",()=>{
 const html=render({edges:[{id:"a",from:"idle",to:"walk",label:"Move"},{id:"b",from:"walk",to:"idle",label:"Stop"},{id:"missing",from:"idle",to:"missing",label:"Orphan"}]});
 assert.match(html,/<svg[^>]*aria-hidden="true"/);
 assert.equal((html.match(/marker-end="url\(#/g)||[]).length,2);
 assert.match(html,/Connections \(2\)/);
 assert.match(html,/Idle to Walk: Move/);
 assert.match(html,/Walk to Idle: Stop/);
 assert.doesNotMatch(html,/Orphan/);
});
