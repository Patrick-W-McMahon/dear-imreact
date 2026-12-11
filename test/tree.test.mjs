import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {test} from "node:test";
import assert from "node:assert/strict";
import {TreeView,treeKeyAction,visibleTreeRows} from "../dist/index.js";

const nodes=[{id:"a",label:"Reference",children:[{id:"b",label:"API",children:[{id:"c",label:"Types"}]},{id:"d",label:"Draft",disabled:true}]},{id:"e",label:"Examples"}];
test("visible tree reports stable hierarchy and ignores descendants of closed branches",()=>{
 const rows=visibleTreeRows(nodes,new Set(["a"]));
 assert.deepEqual(rows.map(r=>[r.node.id,r.parent,r.depth,r.position,r.siblings]),[
  ["a",null,1,1,2],["b","a",2,1,2],["d","a",2,2,2],["e",null,1,2,2]]);
});
test("arrow keys expand, collapse, move to child and return to parent",()=>{
 const open=new Set(["a"]), rows=visibleTreeRows(nodes,open);
 assert.deepEqual(treeKeyAction(rows,open,"a","ArrowRight"),{kind:"focus",id:"b"});
 assert.deepEqual(treeKeyAction(rows,open,"b","ArrowRight"),{kind:"expand",id:"b",open:true});
 assert.deepEqual(treeKeyAction(rows,open,"b","ArrowLeft"),{kind:"focus",id:"a"});
 assert.deepEqual(treeKeyAction(rows,open,"a","ArrowLeft"),{kind:"expand",id:"a",open:false});
 assert.deepEqual(treeKeyAction(rows,open,"b","End"),{kind:"focus",id:"e"});
 assert.equal(treeKeyAction(rows,open,"d","Enter"),undefined);
});
test("renders accessible state, custom icons and per-instance theme settings",()=>{
 const page=renderToStaticMarkup(React.createElement(TreeView,{nodes,defaultExpandedIds:["a"],selectedId:"b",theme:{indent:"24px",selected:"#336699"},renderIcon:()=>"#"}));
 assert.match(page,/role="tree"/);
 assert.match(page,/aria-level="2"/);
 assert.match(page,/aria-label="API"[^>]*aria-selected="true"/);
 assert.match(page,/aria-disabled="true"/);
 assert.match(page,/--di-tree-indent:24px/);
 assert.match(page,/#336699/);
 assert.doesNotMatch(page,/aria-label="Types"/);
});
