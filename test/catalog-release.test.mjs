import test from "node:test";
import assert from "node:assert/strict";
import {catalogRelease} from "../demo/catalog-release.mjs";
const base="https://example.com/catalog/?extra=1#media-gallery";
const style=(name,sha)=>({tagName:"LINK",getAttribute:()=>name+"?v="+sha});
const script=(name,sha)=>({tagName:"SCRIPT",getAttribute:()=>name+"?v="+sha});
const doc=(...elements)=>({querySelectorAll:()=>elements});
const styles=[style("./style.css","11aa22bb33cc"),style("./catalog.css","111122223333")];
test("catalog release uses all three published artifact versions in consistent order",()=>{
 const build=script("./workspace.js","123456789abc");
 assert.equal(catalogRelease(doc(build,...styles),base),"11aa22bb33cc-111122223333-123456789abc");
 assert.equal(catalogRelease(doc(...styles,build),base),"11aa22bb33cc-111122223333-123456789abc");
});
test("catalog release ignores external, malformed, and incomplete manifests",()=>{
 assert.equal(catalogRelease(doc(...styles),base),null);
 assert.equal(catalogRelease(doc(...styles,script("https://evil.test/workspace.js","123456789abc")),base),null);
 assert.equal(catalogRelease(doc(...styles,script("./workspace.js","invalid")),base),null);
});
