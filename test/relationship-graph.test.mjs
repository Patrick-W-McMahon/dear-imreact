import test from "node:test";
import assert from "node:assert/strict";
import {isRelationshipActivation,layoutRelationships} from "../dist/index.js";
const n=(id,level)=>({id,label:id,level});
test("computes deterministic parent-centering and two connectors",()=>{
 const nodes=[n("workspace",0),n("a",1),n("b",1)];
 const links=[{from:"workspace",to:"a"},{from:"workspace",to:"b"}];
 const a=layoutRelationships(nodes,links);
 assert.deepEqual(a,layoutRelationships(nodes,links));
 assert.equal(a.curves.length,2);
 const [root,x,y]=["workspace","a","b"].map(id=>a.nodes.find(node=>node.id===id));
 assert.equal(root.y,(x.y+y.y)/2);
});
test("rejects cycles, foreign endpoints, duplicate IDs and second parents",()=>{
 const a=n("a",0),b=n("b",1),c=n("c",1);
 for(const [nodes,links] of [
   [[a,a],[]], [[a],[{from:"unknown",to:"a"}]], [[a,b],[{from:"a",to:"b"},{from:"b",to:"a"}]], [[a,b,c],[{from:"a",to:"c"},{from:"b",to:"c"}]],
 ])assert.throws(()=>layoutRelationships(nodes,links));
});
test("only click, Enter and Space activate",()=>{
 for(const k of [undefined,"Enter"," "])assert.equal(isRelationshipActivation(k),true);
 for(const k of ["Tab","Escape","ArrowRight"])assert.equal(isRelationshipActivation(k),false);
});

test("renders bounded readable fitting without changing natural-size opt-out",async()=>{
 const {createElement}=await import("react"),{renderToStaticMarkup}=await import("react-dom/server"),{RelationshipGraph}=await import("../dist/index.js");
 const p={label:"Example",nodes:[{id:"root",label:"Root"}],edges:[]};
 const fitted=renderToStaticMarkup(createElement(RelationshipGraph,p));
 assert.match(fitted,/di-relationship-fit/);
 assert.match(fitted,/width:clamp\(504px, 100%, 560px\);height:auto/);
 const native=renderToStaticMarkup(createElement(RelationshipGraph,{...p,fit:false}));
 assert.doesNotMatch(native,/di-relationship-fit|width:clamp/);
 assert.match(native,/<svg[^>]*width="560"/);
});
