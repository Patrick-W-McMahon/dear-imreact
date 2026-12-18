import {test} from "node:test";
import assert from "node:assert/strict";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {Canvas2D} from "../dist/index.js";

test("Canvas2D has a named image and renders server-side without contacting assets",()=>{
 const html=renderToStaticMarkup(createElement(Canvas2D,{label:"Map preview",width:300,height:120,sprites:[]}));
 assert.match(html,/<canvas role="img" aria-label="Map preview" width="300" height="120"/);
 assert.match(html,/>Map preview<\/canvas>/);
 assert.doesNotMatch(html,/src=|tabindex=/i);
});
test("invalid and oversized logical dimensions are bounded",()=>{
 const html=renderToStaticMarkup(createElement(Canvas2D,{label:"Preview",width:Infinity,height:90000,sprites:[]}));
 assert.match(html,/width="1" height="8192"/);
});
