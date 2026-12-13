import test from "node:test";
import assert from "node:assert/strict";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {CandlestickChart,candlestickDomain,classifyOhlc} from "../dist/CandlestickChart.js";

test("OHLC classification validates ordered finite ranges and distinguishes unchanged from a gap",()=>{
 const item={open:9,high:18,low:6,close:12};
 assert.equal(classifyOhlc(item),"up");
 assert.equal(classifyOhlc({...item,close:8}),"down");
 assert.equal(classifyOhlc({...item,close:9}),"flat");
 assert.equal(classifyOhlc({...item,close:5}),"invalid");
 assert.equal(classifyOhlc({...item,high:NaN}),"invalid");
 assert.equal(classifyOhlc(null),"missing");
});
test("domain avoids overflowing or collapsing and ignores invalid extremes",()=>{
 const wrap=ohlc=>({label:"one",ohlc});
 const d=candlestickDomain([wrap({open:-Number.MAX_VALUE,high:Number.MAX_VALUE,low:-Number.MAX_VALUE,close:0}),wrap(null)]);
 assert.equal(d.min,-1); assert.equal(d.max,1);
 const same=candlestickDomain([wrap({open:Number.MAX_VALUE,high:Number.MAX_VALUE,low:Number.MAX_VALUE,close:Number.MAX_VALUE})]);
 assert.ok(same.max>same.min);assert.equal(same.max,1);
 const invalid=candlestickDomain([wrap({open:200,high:10,low:0,close:10}),wrap(null)]);
 assert.equal(invalid.valid,false);
});
test("chart shows readable OHLC and preserves unplotted rows in the accessible table",()=>{
 const data=[{label:"<session>",ohlc:{open:9,high:18,low:6,close:12}},{label:"Gap",ohlc:null},{label:"Bad",ohlc:{open:71,high:9,low:2,close:7}}];
 const html=renderToStaticMarkup(createElement(CandlestickChart,{title:"Prices",data}));
 assert.match(html,/Open 9, High 18, Low 6, Close 12/);assert.match(html,/Inspect candle/);
 assert.match(html,/&lt;session&gt;/);assert.match(html,/Invalid OHLC, not plotted/);
 assert.equal((html.match(/class="di-candle-wick"/g)||[]).length,1);
 assert.equal((html.match(/class="di-candle-body"/g)||[]).length,1);
 assert.match(html,/Higher close, hollow/);assert.match(html,/Lower close, solid/);
});
