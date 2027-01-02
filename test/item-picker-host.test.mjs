import {test} from "node:test";
import assert from "node:assert/strict";
import {createElement as h} from "react";
import {renderToStaticMarkup as render} from "react-dom/server";
import {ItemPickerAppearancePreview,safeItemPickerColor,safeItemPickerImage,mountItemPicker} from "../dist/index.js";

const preview=appearance=>render(h(ItemPickerAppearancePreview,{appearance,baseUrl:"https://example.test/settings/index.html"}));

test("appearance images accept only same-origin HTTP addresses without credentials",()=>{
 const base="https://example.test/settings/index.html";
 assert.equal(safeItemPickerImage("/preview.png",base),"https://example.test/preview.png");
 assert.equal(safeItemPickerImage("a.png",base),"https://example.test/settings/a.png");
 for(const src of ["javascript:alert(1)","data:image/svg+xml,<svg/>","https://other.test/a.png","//other.test/a.png","https://user:pass@example.test/a.png","","x".repeat(1001),null])
  assert.equal(safeItemPickerImage(src,base),undefined,String(src));
 assert.ok(preview({kind:"layout",src:"/preview.png"}).includes('<img src="https://example.test/preview.png"'));
 const bad=preview({kind:"layout",layout:"login",src:"javascript:alert(1)"});
 assert.doesNotMatch(bad,/<img|javascript/);
 assert.match(bad,/data-layout="login"/);
});

test("theme previews use literal colors and ignore unsafe values",()=>{
 for(const c of ["#fff","#112233","#11223344","rgb(1, 2, 3)","rgba(1,2,3,0.5)"])assert.equal(safeItemPickerColor(c),c);
 for(const c of ["url(https://other.test/x)","red;background:url(x)","var(--x)","rgb(1,2,<x>)",3])assert.equal(safeItemPickerColor(c),undefined);
 const html=preview({kind:"theme",background:"#08172a",surface:"url(https://other.test/x)"});
 assert.match(html,/--di-preview-bg:#08172a/);
 assert.doesNotMatch(html,/other.test/);
});

test("menu previews escape labels and reject unknown styles",()=>{
 for(const style of ["fill","bar","outline","solid","text","underline"])assert.match(preview({kind:"menu-style",style}),new RegExp('data-highlight="'+style+'"'));
 assert.equal(preview({kind:"menu-style",style:"toString"}),"");
 assert.equal(preview(undefined),"");
 const html=preview({kind:"menu-style",style:"fill",labels:["<script>","Overview"]});
 assert.match(html,/&lt;script&gt;/);
 assert.doesNotMatch(html,/<script>/);
});

test("mounting into an invalid container returns no picker",()=>{
 assert.equal(mountItemPicker(null,{label:"X",value:null,sections:[],onPick(){}}),null);
});
