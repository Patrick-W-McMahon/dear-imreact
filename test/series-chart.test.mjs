import test from "node:test";
import assert from "node:assert/strict";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {SeriesChart,buildSeriesPlot,columnRuns} from "../dist/SeriesChart.js";

const categories=["North","South","West","East"];
const series=[
 {id:"plan",label:"Planned",values:[10,-20,null,5]},
 {id:"ship",label:"Shipped",values:[30,-40,NaN,-15]},
];
test("signed stacking adds positives and negatives independently, and grouped marks start at zero",()=>{
 const stacked=buildSeriesPlot(categories,series,true);
 const group=buildSeriesPlot(categories,series);
 assert.deepEqual(stacked.marks[1],[{value:30,from:.25,to:1},{value:-40,from:-.5,to:-1.5},null,{value:-15,from:0,to:-.375}]);
 assert.deepEqual(group.marks[1][0],{value:30,from:0,to:.75});
 assert.ok(stacked.ticks.includes(0));assert.ok(stacked.min<=-1.5);assert.ok(stacked.max>=1);
});
test("missing cells break runs and extreme layout remains finite",()=>{
 assert.deepEqual(columnRuns([null,1,2,null,3,null]),[[{i:1,value:1},{i:2,value:2}],[{i:4,value:3}]]);
 const extreme=buildSeriesPlot(["one"],[{id:"a",label:"A",values:[Number.MAX_VALUE]},{id:"b",label:"B",values:[Number.MAX_VALUE]}],true);
 assert.equal(extreme.marks[1][0].to,2);assert.ok(extreme.ticks.every(Number.isFinite));
 const render=renderToStaticMarkup(createElement(SeriesChart,{title:"Extremes",kind:"bar",arrangement:"stacked",categories:["one"],series:[{id:"a",label:"A",values:[Number.MAX_VALUE]},{id:"b",label:"B",values:[Number.MAX_VALUE]}]}));
 assert.doesNotMatch(render,/Infinity|NaN/);
});
test("variations use distinct geometry and expose series names and data table",()=>{
 const render=(variation)=>renderToStaticMarkup(createElement(SeriesChart,{title:"Totals",categories,series,categoryLabel:"Region",valueLabel:"Hours",...variation}));
 assert.match(render({kind:"bar",orientation:"horizontal"}),/data-orientation="horizontal"/);
 assert.match(render({kind:"bar",arrangement:"stacked"}),/data-arrangement="stacked"/);
 assert.match(render({kind:"area"}),/class="di-series-area"/);
 assert.doesNotMatch(render({kind:"line"}),/class="di-series-area"/);
 assert.match(render({kind:"area"}),/Hours by region/);
 assert.match(render({kind:"area"}),/No data/);
 assert.match(render({kind:"line"}),/aria-label="Series legend"/);
});
