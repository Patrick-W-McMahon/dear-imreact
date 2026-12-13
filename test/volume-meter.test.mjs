import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {VolumeMeter} from "../dist/index.js";
const render=props=>renderToStaticMarkup(React.createElement(VolumeMeter,props));
test("meter is accessible, clamps samples and rotates from left to right",()=>{
 assert.match(render({level:0}),/aria-valuenow="0".*rotate\(-56deg\)/s);
 assert.match(render({level:.5,label:"Playback"}),/aria-valuenow="50".*rotate\(0deg\)/s);
 assert.match(render({level:2}),/aria-valuenow="100".*rotate\(56deg\)/s);
});
test("unavailable differs from silent and never renders a needle",()=>{
 for(const level of [null,NaN,Infinity]){const html=render({level});assert.match(html,/No reading/); assert.doesNotMatch(html,/role="meter"|di-volume-needle/);}
});

test("all three variants reflect the same level without requiring an input source",()=>{
 const bar=render({variant:"bar",level:.5}),segments=render({variant:"segments",level:.5});
 assert.match(bar,/aria-valuenow="50".*inline-size:50%/s);
 assert.equal((segments.match(/data-active="true"/g)||[]).length,8);
 assert.match(segments,/aria-valuenow="50"/);
});