import {test} from "node:test";
import assert from "node:assert/strict";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {Breadcrumbs} from "../dist/index.js";

const items=Array.from({length:7},(_,i)=>({id:String(i),label:"Page "+i,href:"/path/"+i}));
const render=(props)=>renderToStaticMarkup(createElement(Breadcrumbs,props));

test("empty breadcrumbs emit no landmark",()=>assert.equal(render({items:[]}),""));
test("an uncollapsed path uses native links and a single current page",()=>{
  const html=render({items:items.slice(0,3),label:"Project path"});
  assert.match(html,/<nav class="di-breadcrumbs" aria-label="Project path"><ol/);
  assert.match(html,/<a href="\/path\/0">Page 0<\/a>/);
  assert.match(html,/<span aria-current="page">Page 2<\/span>/);
  assert.doesNotMatch(html,/details|href="\/path\/2"/);
});
test("overflow retains every crumb in order, keeping the root and final visible",()=>{
  const html=render({items,maxVisible:4});
  assert.match(html,/<summary aria-label="Show 4 hidden breadcrumbs">…<\/summary>/);
  assert.match(html,/<\/details><\/li><li><span[^>]*>›<\/span><a href="\/path\/5"/);
  assert.deepEqual(Array.from(html.matchAll(/Page (\d)/g),m=>Number(m[1])),[0,1,2,3,4,5,6]);
  assert.doesNotMatch(html,/role="menu"|href="\/path\/6"/);
});
test("invalid caps are normalized and missing href remains text",()=>{
  const html=render({items:[...items.slice(0,5),{id:"missing",label:"Intermediate"},items[6]],maxVisible:2});
  assert.match(html,/<summary aria-label="Show 5 hidden breadcrumbs"/);
  assert.match(html,/<span>Intermediate<\/span>/);
});
