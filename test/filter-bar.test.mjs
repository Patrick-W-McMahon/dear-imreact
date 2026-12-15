import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import test from "node:test";
import assert from "node:assert/strict";
import {FilterBar} from "../dist/index.js";

const facets=[
 {id:"group",label:"Group",allLabel:"All groups",options:[{label:"East",value:"east"}]},
 {id:"project",label:"Project",searchable:true,options:[{label:"North",value:"north"}]},
];
const render=(props={})=>renderToStaticMarkup(React.createElement(FilterBar,{
 label:"Report filters",facets,values:{},matchingCount:0,totalCount:5,onChange:()=>{},onClear:()=>{},...props,
}));
test("labels native and searchable controls, with a polite zero-match result",()=>{
 const html=render();
 assert.match(html,/role="group" aria-label="Report filters"/);
 const id=/<select id="([^"]+)"/.exec(html)?.[1];
 assert.ok(id && html.includes('for="'+id+'">Group'));
 assert.match(html,/role="combobox"[^>]*aria-label="Project"/);
 assert.match(html,/role="status" aria-live="polite" aria-atomic="true"[^>]*>Showing 0 of 5 results/);
 assert.match(html,/<button type="button" disabled="">Clear filters/);
});
test("host supplies related options and may clear a stale dependent value",()=>{
 const html=render({values:{group:"east",project:"north"},matchingCount:2,facets:[
  facets[0],{...facets[1],options:[{value:"south",label:"South"}]},
 ]});
 assert.match(html,/value="option:east" selected=""/);
 assert.match(html,/role="combobox"[^>]*value="All"/);
 assert.doesNotMatch(html,/>North</);
 assert.match(html,/<button type="button">Clear filters/);
 assert.match(html,/>Showing 2 of 5 results/);
});
test("a host option named all is distinct from clearing, with accessible disabled states",()=>{
 const html=render({disabled:true,facets:[{id:"group",label:"Group",options:[{label:"A group named All",value:"all"}]}],
 values:{group:"all"},formatCount:(shown,total)=>shown+"/"+total+" entries"});
 assert.match(html,/value="all">All/);
 assert.match(html,/value="option:all" selected="">A group named All/);
 assert.match(html,/<select[^>]* disabled=""/);
 assert.match(html,/<button type="button" disabled="">Clear filters/);
 assert.match(html,/>0\/5 entries/);
});
