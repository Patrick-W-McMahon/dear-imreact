import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import assert from "node:assert/strict";
import test from "node:test";
import {WorkspaceTaskbar} from "../dist/index.js";

test("a taskbar displays app-owned states and exposes labeled workspace controls",()=>{
 const items=[
  {id:"notes",label:"Notes",icon:React.createElement("svg"),windowId:"window-notes",status:"open"},
  {id:"calculator",label:"Calculator",icon:"+",windowId:"window-calc",status:"minimized"},
  {id:"files",label:"Files",icon:"F",disabled:true}
 ];
 const html=renderToStaticMarkup(React.createElement(WorkspaceTaskbar,{
  items,activeId:"notes",label:"Workspace apps",className:"my-shell",onActivate(){throw Error("no automatic activation");}
 }));
 assert.match(html,/<nav class="di-taskbar my-shell" aria-label="Workspace apps"/);
 assert.match(html,/aria-label="Focus Notes" aria-current="true" aria-controls="window-notes"/);
 assert.match(html,/aria-label="Restore Calculator" aria-controls="window-calc"/);
 assert.match(html,/aria-label="Launch Files"[^>]* disabled/);
 assert.equal((html.match(/aria-current="true"/g)||[]).length,1);
 assert.equal((html.match(/class="di-taskbar__icon" aria-hidden="true"/g)||[]).length,3);
 assert.equal(items[1].status,"minimized");
});
