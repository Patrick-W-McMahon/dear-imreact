import assert from "node:assert/strict";
import test from "node:test";
import {createElement as h} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {BreakdownBar} from "../dist/index.js";
const s=(id,value)=>({id,label:id,value});
const view=(segments,rest)=>renderToStaticMarkup(h(BreakdownBar,{label:"Package size",segments,formatValue:n=>n+" B",...rest}));
test("composition is a named figure, not a progressbar, and keeps textual data",()=>{
 const out=view([s("Code",1),s("Image",3),s("Zero",0)]);
 assert.match(out,/figure[^>]*aria-labelledby="[^"]+"/);
 assert.doesNotMatch(out,/progressbar/);
 assert.match(out,/Total: <b>4 B/);
 assert.match(out,/>Code<\/span><b[^>]*>1 B/);
 assert.match(out,/>Zero<\/span><b[^>]*>0 B/);
 assert.equal((out.match(/class="di-breakdown-segment"/g)||[]).length,2);
});
test("invalid and empty values are not painted or turned into measurements",()=>{
 const out=view([s("Unknown",NaN),s("Negative",-9),s("Infinite",Infinity)]);
 assert.equal((out.match(/Unavailable/g)||[]).length,3);
 assert.match(out,/No measured amounts/);
 assert.doesNotMatch(out,/Total:|class="di-breakdown-segment"/);
});
test("extreme weights stay finite and hidden total stays hidden",()=>{
 const out=view([s("A",Number.MAX_VALUE),s("B",Number.MAX_VALUE)]);
 assert.doesNotMatch(out,/Infinity|Total:/);
 assert.equal((out.match(/flex-grow:1/g)||[]).length,2);
 assert.doesNotMatch(view([s("A",1)],{showTotal:false}),/Total:/);
});

test("segment numbers are optional while breakdown values remain",()=>{
 const rows=[s("Code",1),s("Image",3)];
 const normal=view(rows);
 assert.match(normal,/class="di-breakdown-number">1/);
 assert.match(normal,/class="di-breakdown-swatch"[^>]*><\/span>1<\/span>/);
 const plain=view(rows,{showSegmentNumbers:false});
 assert.equal((plain.match(/class="di-breakdown-segment"/g)||[]).length,2);
 assert.doesNotMatch(plain,/di-breakdown-number|<\/span>[12]<\/span>/);
 assert.match(plain,/>Code<\/span><b[^>]*>1 B/);
 assert.match(plain,/>Image<\/span><b[^>]*>3 B/);
});

test("bar size defaults to regular and allows three height presets",()=>{
 assert.match(view([s("A",1)]),/data-breakdown-size="regular"/);
 for(const size of ["thin","thick"])assert.match(view([s("A",1)],{size}),new RegExp('data-breakdown-size="'+size+'"'));
});
