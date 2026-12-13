import test from "node:test";
import assert from "node:assert/strict";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {BubbleChart,CompositionChart,bubbleRadius,compositionShares} from "../dist/CompositionChart.js";

test("composition shares omit null, zero and negative input without overflowing an extreme sum",()=>{
 const shares=compositionShares([Number.MAX_VALUE,Number.MAX_VALUE,null,-3,0,NaN].map((value,i)=>({label:String(i),value})));
 assert.deepEqual(shares,[.5,.5,0,0,0,0]);
 assert.deepEqual(compositionShares([{label:"Zero",value:0}]),[0]);
});

test("composition produces numeric arcs and differentiates the empty center, while data stays literal",()=>{
 const data=[{label:"<a>",value:1},{label:"Second",value:3}];
 const render=kind=>renderToStaticMarkup(createElement(CompositionChart,{kind,title:"Parts",data}));
 assert.match(render("pie"),/ L 160 115 Z/);
 assert.match(render("donut"),/A 56 56/);
 assert.match(render("donut"),/25%/);
 assert.match(render("pie"),/&lt;a&gt;/);
 assert.doesNotMatch(render("pie"),/<a>/);
});

test("bubble radius encodes area, invalid geometry remains in a readable table",()=>{
 assert.equal(bubbleRadius(25,100),14);
 assert.equal(bubbleRadius(100,100),28);
 assert.equal(bubbleRadius(-1,100),0);
 assert.equal(bubbleRadius(1,Infinity),0);
 const html=renderToStaticMarkup(createElement(BubbleChart,{title:"Teams",xLabel:"X",yLabel:"Y",sizeLabel:"Size",
  data:[{label:"A",x:12,y:-3,size:10},{label:"B",x:Infinity,y:3,size:5,category:"Not seen"}]}));
 assert.equal((html.match(/<circle/g)||[]).length,1);
 assert.match(html,/Circle area: Size/);
 assert.match(html,/Not plotted/);
 assert.match(html,/No data/);
});
