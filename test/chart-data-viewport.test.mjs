import test from "node:test";
import assert from "node:assert/strict";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {BasicChart} from "../dist/BasicChart.js";
import {ChartDataViewport} from "../dist/ChartDataViewport.js";

test("BasicChart uses a read-only SpreadsheetViewport and preserves custom text and empty values",()=>{
 const render=data=>renderToStaticMarkup(createElement(BasicChart,{
  title:"Fixture totals",kind:"line",unit:"USD",data,formatValue:value=>"USD "+value.toFixed(1)
 }));
 const html=render([{label:"<first>",value:7.5},{label:"Pending",value:null}]);
 assert.match(html,/di-spreadsheet-viewport di-chart-sheet/);
 assert.match(html,/role="grid" aria-label="Fixture totals data"[^>]+aria-readonly="true"/);
 assert.match(html,/role="rowheader"[^>]+>\&lt;first\&gt;/);
 assert.match(html,/Value \(USD\)/);
 assert.match(html,/data-c="0"[^>]+>USD 7.5/);
 assert.match(html,/data-c="0"[^>]+>No data/);
 assert.doesNotMatch(render([]),/di-chart-sheet/);
});

test("chart data projects display values only for the bounded spreadsheet window",()=>{
 let projected=0;
 const html=renderToStaticMarkup(createElement(ChartDataViewport,{
  label:"Long report",rowCount:1000,categoryHeader:"Day",headers:["Count","Comment"],
  rowLabel:i=>"Day "+i,displayValue:(i,j)=>{projected++;return j?"Test text":String(i);}
 }));
 assert.ok(projected>0&&projected<100);
 assert.match(html,/aria-rowcount="1001"/);
 assert.match(html,/aria-colcount="3"/);
 assert.match(html,/aria-hidden="true" style="height:/);
 assert.doesNotMatch(html,/Day 999/);
});
