import test from "node:test";
import assert from "node:assert/strict";
import {layoutOrgChart,MAX_ORG_CHART_NODES,OrgChart} from "../dist/index.js";
const n=(id,parentId)=>({id,parentId,label:id});
test("public exports and deterministic top-down forest",()=>{
  assert.equal(typeof OrgChart,"function");
  const input=[n("c","a"),n("b"),n("a"),n("d","a"),n("e","c")],g=layoutOrgChart(input);
  assert.deepEqual(g.roots,["b","a"]);
  assert.deepEqual(g.nodes.map(e=>e.node.id),["b","a","c","e","d"]);
  const at=id=>g.nodes.find(e=>e.node.id===id);
  assert.ok(at("c").y>at("a").y&&at("e").y>at("c").y);
  assert.equal(at("a").x,(at("c").x+at("d").x)/2);
  assert.deepEqual(g.edges.map(e=>[e.from,e.to]),[["a","c"],["c","e"],["a","d"]]);
  assert.ok(at("b").x+g.nodeWidth<at("c").x);
});
test("collapse omits descendants and curves, preserving roots and independent branches",()=>{
  const input=[n("root"),n("a","root"),n("b","root"),n("leaf","a"),n("other")],g=layoutOrgChart(input,new Set(["a","unknown"]));
  assert.deepEqual(g.nodes.map(e=>e.node.id),["root","a","b","other"]);
  assert.deepEqual(g.edges.map(e=>e.to),["a","b"]);
  assert.equal(g.nodes[1].reports,1);assert.equal(g.nodes[1].collapsed,true);
});
test("unknown manager and circular records keep all people and break only one edge per cycle",()=>{
  const input=Object.freeze([n("external","hidden"),n("x","y"),n("y","x"),n("tail","y"),n("solo","solo"),n("valid"),n("report","valid")].map(Object.freeze));
  const g=layoutOrgChart(input);
  assert.equal(g.missingParents,1);assert.equal(g.recoveredCycles,2);
  assert.deepEqual(g.roots,["external","x","solo","valid"]);assert.equal(g.nodes.length,input.length);
  assert.deepEqual(g.edges.map(e=>[e.from,e.to]),[["x","y"],["y","tail"],["valid","report"]]);
  assert.equal(input[1].parentId,"y");
});
test("bounded long chain is iteratively laid out and malformed inputs fail safely",()=>{
  const long=Array.from({length:MAX_ORG_CHART_NODES},(_,i)=>n(String(i),i?String(i-1):null));
  const g=layoutOrgChart(long,new Set(),{nodeWidth:999,nodeHeight:-1});
  assert.equal(g.nodes.length,500);assert.equal(g.edges.length,499);assert.equal(g.nodeWidth,420);assert.equal(g.nodeHeight,52);
  assert.throws(()=>layoutOrgChart([...long,n("too much")]),/500/);
  assert.throws(()=>layoutOrgChart([n("one"),n("one")]),/duplicate/);
  assert.throws(()=>layoutOrgChart([{id:"one",label:42}]),/Invalid/);
  assert.equal(layoutOrgChart([]).nodes.length,0);
});
