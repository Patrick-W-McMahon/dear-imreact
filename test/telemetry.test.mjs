import test from "node:test";
import assert from "node:assert/strict";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {ModelCapabilityCard,TelemetryGauge,normalizeGauge} from "../dist/Telemetry.js";
test("telemetry ranges handle unknown, clipped and signed extreme values",()=>{
 assert.equal(normalizeGauge(null,0,10),null);
 assert.equal(normalizeGauge(5,10,10),null);
 assert.deepEqual(normalizeGauge(120,0,100),{clamped:100,fraction:1,outside:true});
 assert.equal(normalizeGauge(0,-Number.MAX_VALUE,Number.MAX_VALUE).fraction,.5);
});
test("gauge never fakes an unknown value and discloses outside-range readings",()=>{
 const render=value=>renderToStaticMarkup(createElement(TelemetryGauge,{label:"Signal",value,unit:"%",status:"warning"}));
 assert.doesNotMatch(render(null),/role="meter"/);
 assert.match(render(null),/No reading/);
 assert.match(render(120),/aria-valuenow="100"/);
 assert.match(render(120),/120 %, Warning, outside display range/);
});
test("capability card distinguishes verified support from missing evidence",()=>{
 const html=renderToStaticMarkup(createElement(ModelCapabilityCard,{name:"<sample>",capabilities:[{id:"v",label:"Vision",state:"unverified"},{id:"c",label:"Chat",state:"supported"}]}));
 assert.match(html,/&lt;sample&gt;/);assert.match(html,/Not verified/);assert.match(html,/Supported/);
 assert.doesNotMatch(html,/iframe|fetch\(/);
});

test("radial, bar and segmented meters share the same bounded reading",()=>{
 const render=(variant,value=65)=>renderToStaticMarkup(createElement(TelemetryGauge,{label:"CPU",value,limit:100,unit:"%",variant}));
 for(const variant of ["radial","bar","segmented"]) assert.match(render(variant),/aria-valuenow="65"/);
 assert.match(render("radial"),/<circle[^>]+stroke-dasharray="65 100"/);
 assert.match(render("bar"),/inline-size:65%/);
 assert.equal((render("segmented").match(/inline-size:100%/g)||[]).length,6);
 assert.match(render("segmented"),/inline-size:50%/);
 assert.doesNotMatch(render("bar",null),/role="meter"/);
});
