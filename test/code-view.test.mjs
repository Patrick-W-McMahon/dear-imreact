import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import assert from "node:assert/strict";
import {test} from "node:test";
import {CodeView} from "../dist/index.js";

const e=React.createElement;
test("Code View renders markup literally as selectable, read-only text",()=>{
 const html=renderToStaticMarkup(e(CodeView,{value:"<script>alert(1)</script>",label:"Example",language:"JavaScript"}));
 assert.match(html.replace(/<span class="di-code-token" data-token="[^"]+">([^<]*)<\/span>/g,"$1"),/<pre[^>]*tabindex="0"[^>]*><code>&lt;script&gt;alert\(1\)&lt;\/script&gt;<\/code>/);
 assert.doesNotMatch(html,/<script|<textarea/);
 assert.match(html,/aria-label="Copy Example"/);
});
test("Code View edit mode uses a labeled editor and respects controlled read-only state",()=>{
 const html=renderToStaticMarkup(e(CodeView,{value:"const a = 1;",mode:"edit",label:"Example",wrap:false,showCopy:false}));
 assert.match(html,/<textarea[^>]*aria-label="Example editor"[^>]*wrap="off"[^>]*readonly=""/);
 assert.doesNotMatch(html,/Copy Example|<pre/);
 const writable=renderToStaticMarkup(e(CodeView,{value:"draft",mode:"edit",onChange(){}}));
 assert.doesNotMatch(writable,/readonly/);
 assert.match(writable,/>draft<\/textarea>/);
});

test("Code View navigation is strictly optional and keeps the source literal",()=>{
 const source="first\r\n\tsecond\n";
 const base=renderToStaticMarkup(e(CodeView,{value:source}));
 assert.doesNotMatch(base,/di-code-view-gutter|di-code-view-minimap/);
 const aided=renderToStaticMarkup(e(CodeView,{value:source,label:"Draft",lineNumbers:true,minimap:true,wrap:false}));
 assert.ok(aided.includes("<code>"+source+"</code>"));
 assert.match(aided,/class="di-code-view-gutter" aria-hidden="true"/);
 assert.match(aided,/role="slider"[^>]*aria-label="Draft scroll position"[^>]*aria-orientation="vertical"/);
 assert.match(aided,/aria-valuemin="0" aria-valuemax="100"/);
});
test("large wrapped source gets a genuine no-wrap hint and only one editing surface",()=>{
 const value="x".repeat(250001);
 const aided=renderToStaticMarkup(e(CodeView,{value,mode:"edit",minimap:true,lineNumbers:true,wrap:true}));
 assert.doesNotMatch(aided,/di-code-view-mirror|di-code-view-gutter"/);
 assert.match(aided,/Turn off wrapping to show line numbers/);
 assert.equal((aided.match(/<textarea/g)||[]).length,1);
 assert.ok(aided.length<value.length+3000);
});
test("the minimap work and markup are bounded independently of source line count",async()=>{
 const {lineStarts,minimapPath,MAX_MINIMAP_SAMPLES}=await import("../dist/codeNavigation.js");
 assert.deepEqual(lineStarts("a\r\nb\rc\n"),[0,3,5,7]);
 const value="code example\n".repeat(35000),starts=lineStarts(value),path=minimapPath(value,starts);
 assert.equal(starts.length,35001);
 assert.ok((path.match(/M/g)||[]).length<=MAX_MINIMAP_SAMPLES);
 assert.ok(path.length<3000);
});

test("Code View highlights supported languages and preserves every character",async()=>{
 const {tokenizeCode}=await import("../dist/codeSyntax.js");
 for(const [language,text,kind] of [["TypeScript","const x: number = 3;","keyword"],["Python","# sample\nreturn None","comment"],["JSON",'{"enabled":true}',"name"]]){
  const tokens=tokenizeCode(text,language);
  assert.equal(tokens.map(x=>x.text).join(""),text);
  assert.ok(tokens.some(x=>x.kind===kind));
 }
 assert.equal(tokenizeCode("const x = 3","plain"),null);
 assert.equal(tokenizeCode("true ".repeat(15000),"JSON"),null);
 const html=renderToStaticMarkup(e(CodeView,{value:"return None",language:"Python",syntaxColors:{keyword:"#773399"}}));
 assert.match(html,/--di-code-syntax-keyword:#773399/);
 assert.match(html,/data-token="keyword">return/);
});
