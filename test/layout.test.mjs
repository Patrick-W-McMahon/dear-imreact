import {test} from "node:test";
import assert from "node:assert/strict";
import {stack,findStack,moveTab,resizeSplit,selectTab} from "../dist/layout.js";
const base=()=>({kind:"split",id:"root",axis:"horizontal",ratio:.5,first:stack("a",["one","two"]),second:stack("b",["three"])});
test("activates a tab without mutating or needlessly replacing layout",()=>{
 const a=base(), b=selectTab(a,"a","two");
 assert.equal(findStack(b,"a").active,"two");
 assert.equal(findStack(a,"a").active,"one");
 assert.equal(b.second,a.second);
 assert.equal(selectTab(b,"a","two"),b);
});
test("docks into a tab stack and collapses the empty split",()=>{
 const a=base(), b=moveTab(a,"b","three","a","center","unused");
 assert.deepEqual(b,stack("a",["one","two","three"],"three"));
 assert.equal(a.second.active,"three");
});
test("splits a stack without dropping its remaining tab",()=>{
 const b=moveTab(base(),"a","one","a","top","new");
 assert.equal(b.first.axis,"vertical");
 assert.equal(findStack(b,"new").active,"one");
 assert.deepEqual(findStack(b,"a").tabs,["two"]);
});
test("invalid targets and conflicting IDs do not drop anything",()=>{
 const a=base(); assert.equal(moveTab(a,"a","one","missing","top","new"),a);
 assert.equal(moveTab(a,"a","one","b","top","b"),a);
 assert.equal(resizeSplit(a,"root",Infinity),a);
 assert.equal(resizeSplit(a,"root",.99).ratio,.88);
});
