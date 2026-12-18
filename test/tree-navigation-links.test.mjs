import {test} from "node:test";
import assert from "node:assert/strict";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {TreeView} from "../dist/index.js";

test("optional tree link leaves keep native href, selected page and roving focus",()=>{
 const nodes=[{id:"group",label:"Group",children:[{id:"audio",label:"Audio"},{id:"disabled",label:"Disabled",disabled:true}]}];
 const markup=renderToStaticMarkup(createElement(TreeView,{nodes,defaultExpandedIds:["group"],selectedId:"audio",getHref:node=>"#"+node.id}));
 assert.match(markup,/<div role="treeitem" aria-label="Group"/);
 assert.match(markup,/<a href="#audio" role="treeitem" aria-label="Audio"[^>]*aria-current="page"[^>]*tabindex="0"/);
 assert.match(markup,/<div role="treeitem" aria-label="Disabled"/);
 assert.doesNotMatch(markup,/href="#(?:group|disabled)"/);
});
