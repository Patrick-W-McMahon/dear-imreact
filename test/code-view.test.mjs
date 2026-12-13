import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import assert from "node:assert/strict";
import {test} from "node:test";
import {CodeView} from "../dist/index.js";

const e=React.createElement;
test("Code View renders markup literally as selectable, read-only text",()=>{
 const html=renderToStaticMarkup(e(CodeView,{value:"<script>alert(1)</script>",label:"Example",language:"JavaScript"}));
 assert.match(html,/<pre[^>]*tabindex="0"[^>]*><code>&lt;script&gt;alert\(1\)&lt;\/script&gt;<\/code>/);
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
