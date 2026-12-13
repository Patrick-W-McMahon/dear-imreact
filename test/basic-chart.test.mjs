import test from "node:test";
import assert from "node:assert/strict";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {BasicChart,chartGeometry} from "../dist/BasicChart.js";

const sample=[{label:"Incoming",value:12},{label:"Missing",value:null},{label:"Outgoing",value:-3}];

test("geometry maps signed, non-finite, zero and near-limit values safely",()=>{
 const g=chartGeometry([...sample,{label:"Invalid",value:Infinity}]);
 assert.deepEqual(g.normalized,[1,null,-.25,null]);assert.deepEqual(g.values,[12,null,-3,null]);
 assert.equal(g.max,1);assert.equal(g.min,-.25);
 assert.deepEqual(chartGeometry([]).ticks.map(t=>t.value),[0,.25,.5,.75,1]);
 const extremes=chartGeometry([{label:"Min",value:-Number.MAX_VALUE},{label:"Max",value:Number.MAX_VALUE}]);
 assert.ok(extremes.ticks.every(t=>Number.isFinite(t.value)));
});

test("bar and line produce different marks and stop the line at gaps",()=>{
 const html=kind=>renderToStaticMarkup(createElement(BasicChart,{title:"Example",kind,unit:"items",data:sample}));
 assert.equal((html("bar").match(/<rect/g)||[]).length,2);
 assert.equal((html("line").match(/<circle/g)||[]).length,2);
 const path=html("line").match(/class="di-basic-chart-line" d="([^"]*)"/)[1];
 assert.equal((path.match(/M/g)||[]).length,2);assert.doesNotMatch(path,/L/);
 assert.match(html("bar"),/Inspect point/);assert.match(html("line"),/Value \(items\)/);
});

test("empty inputs remain readable and labels are literal text",()=>{
 const html=renderToStaticMarkup(createElement(BasicChart,{kind:"bar",title:"Less < More",data:[{label:"<script>",value:null}]}));
 assert.match(html,/No data to plot/);assert.match(html,/&lt;script&gt;/);assert.doesNotMatch(html,/<script/);
 assert.doesNotMatch(html,/<svg/);
});
