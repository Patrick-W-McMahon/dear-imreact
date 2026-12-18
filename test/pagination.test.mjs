import {test} from "node:test";
import assert from "node:assert/strict";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {Pagination} from "../dist/index.js";

const render=(page,pageCount,extra={})=>renderToStaticMarkup(createElement(Pagination,{page,pageCount,onPageChange:()=>{},...extra}));
const pages=html=>[...html.matchAll(/aria-label="Page (\d+)"/g)].map(match=>Number(match[1]));
test("zero or one page renders no redundant navigation",()=>{
  for(const count of [0,1,-1,NaN,Infinity])assert.equal(render(1,count),"");
});
test("a short count shows every page and labels the current one",()=>{
  const html=render(3,6,{ariaLabel:"Results pages"});
  assert.deepEqual(pages(html),[1,2,3,4,5,6]);
  assert.match(html,/aria-label="Results pages"/);
  assert.match(html,/aria-label="Page 3" aria-current="page"/);
  assert.doesNotMatch(html,/di-pagination-gap/);
});
test("long counts show edge pages and a bounded neighborhood",()=>{
  assert.deepEqual(pages(render(1,24)),[1,2,3,4,5,24]);
  const middle=render(12,24);
  assert.deepEqual(pages(middle),[1,11,12,13,24]);
  assert.equal((middle.match(/class="di-pagination-gap" aria-hidden="true"/g)??[]).length,2);
  assert.deepEqual(pages(render(24,24)),[1,20,21,22,23,24]);
  assert.ok(pages(render(999999,Number.MAX_SAFE_INTEGER)).length<9);
});
test("invalid pages clamp for display and endpoint controls disable",()=>{
  assert.match(render(-5,20),/disabled="">Previous/);
  assert.match(render(50,20),/disabled="">Next/);
  assert.match(render(NaN,20),/aria-label="Page 1" aria-current="page"/);
});
test("compact and jump layouts share the controlled current page",()=>{
  assert.match(render(3,24,{variant:"compact"}),/Page 3 of 24/);
  assert.deepEqual(pages(render(3,24,{variant:"compact"})),[]);
  assert.match(render(3,24,{variant:"jump"}),/type="text" inputMode="numeric"/);
  assert.match(render(1,24,{showFirstLast:true}),/disabled="">First/);
  assert.match(render(24,24,{showFirstLast:true}),/disabled="">Last/);
});
