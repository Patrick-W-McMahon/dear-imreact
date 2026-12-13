import {readdir,readFile} from "node:fs/promises";
import {test} from "node:test";
import assert from "node:assert/strict";
const read=name=>readFile(new URL("../"+name,import.meta.url),"utf8");
test("every catalog route has paired source and an executable React preview",async()=>{
 const demo=await read("demo/main.mjs");
 for(const id of ["docking","tree-view","collapsible-panel","editable-list","spreadsheet-viewport","data-grid","card-grid","quick-actions","schema-form","number-controls","pan-zoom","countdown","color-picker","window-dialogs","code-view","combobox","menu-bar","ribbon","context-menu"]) assert.ok(demo.includes('id:"'+id+'"'));
 const sourceImports=Array.from(demo.matchAll(/from "(\.\/examples\/[^"]+)\?source"/g),m=>m[1]);
 const examples=(await readdir(new URL("../demo/examples/",import.meta.url))).filter(name=>name.endsWith(".jsx")).map(name=>"./examples/"+name).sort();
 assert.deepEqual([...sourceImports].sort(),examples);
 assert.ok(sourceImports.includes("./examples/card-basic.jsx"));
 assert.ok(sourceImports.includes("./examples/tree-search.jsx"));
 for(const file of sourceImports){
  assert.ok(demo.includes('from "'+file+'"'));
  const example=await read("demo/"+file.slice(2));
  assert.match(example,/export default function [A-Z][\w]*/);
  assert.doesNotMatch(example,/React\.createElement/);
  assert.match(example,/<[A-Z][a-zA-Z]/);
 }
 assert.ok(demo.includes('href:"https://github.com/Patrick-W-McMahon/dear-imreact"'));
 assert.ok(demo.includes("Back to GitHub repo"));
 assert.match(await read("demo/index.html"),/catalog\.css/);
});

test("catalog examples collapse source by default using the shared widgets",async()=>{
 const demo=await read("demo/main.mjs");
 assert.match(demo,/h\(CollapsiblePanel,\{title:"React example",defaultOpen:false,/);
 assert.match(demo,/h\(CodeView,\{value:source,label:"Source for "\+title,language:"JSX"\}\)/);
});

test("the README component catalog links every current demo exactly once",async()=>{
 const demo=await read("demo/main.mjs"),readme=await read("README.md");
 const routes=[...demo.matchAll(/^ \{id:"([^"]+)",name:"[^"]+"/gm)].map(x=>x[1]).sort();
 const catalog=readme.split("## Component catalog")[1].split("## Run the catalog locally")[0];
 const links=[...catalog.matchAll(/github\.io\/dear-imreact\/#([\w-]+)/g)].map(x=>x[1]).sort();
 assert.deepEqual(links,routes);
});
