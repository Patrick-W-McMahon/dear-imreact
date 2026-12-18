import {test} from "node:test";
import assert from "node:assert/strict";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {Breadcrumbs} from "../dist/index.js";

const items=[{id:"home",label:"Workspace",href:"/work"},{id:"current",label:"Audio",href:"/work/audio"}];
const render=(props)=>renderToStaticMarkup(createElement(Breadcrumbs,{items,...props}));
const pathEditor={path:"/work/audio",onPathSubmit(){}};

test("simple breadcrumbs retain their original markup and inactive current link",()=>{
 const html=render();
 assert.match(html,/<span aria-hidden="true" class="di-breadcrumb-separator">›<\/span>/);
 assert.match(html,/<span aria-current="page">Audio<\/span>/);
 assert.doesNotMatch(html,/path-blank|Edit path|href="\/work\/audio"/);
});

test("Explorer mode provides slash separators, path editing and real links including the current page",()=>{
 const html=render({pathEditor});
 assert.match(html,/<span aria-hidden="true" class="di-breadcrumb-separator">\/<\/span>/);
 assert.match(html,/<a href="\/work">Workspace<\/a>/);
 assert.match(html,/<a href="\/work\/audio" aria-current="page">Audio<\/a>/);
 assert.match(html,/di-breadcrumb-path-blank/);
 assert.match(html,/<button type="button">Edit path<\/button>/);
 assert.doesNotMatch(html,/<form|<input/);
});

test("Explorer mode remains editable with no breadcrumbs and honors an explicit separator",()=>{
 const empty=render({items:[],pathEditor:{...pathEditor,editLabel:"Change path"}});
 assert.match(empty,/<button type="button">Change path<\/button>/);
 const custom=render({pathEditor,separator:"::"});
 assert.match(custom,/di-breadcrumb-separator">::<\/span>/);
});
