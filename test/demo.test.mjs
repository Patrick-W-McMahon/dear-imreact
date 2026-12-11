import {readFile} from "node:fs/promises";
import {test} from "node:test";
import assert from "node:assert/strict";
test("the published demo lists every widget and links back to the repository",async()=>{
 const demo=await readFile(new URL("../demo/index.html",import.meta.url),"utf8");
 const published=await readFile(new URL("../docs/index.html",import.meta.url),"utf8");
 assert.equal(demo,published);
 for(const hash of ["app","tree-view","collapsible-panel"]) assert.ok(demo.includes('href="#'+hash+'"'));
 assert.ok(demo.includes('href="https://github.com/Patrick-W-McMahon/dear-imreact"'));
 assert.ok(demo.includes('Back to GitHub repo</a>'));
});
