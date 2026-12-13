import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import assert from 'node:assert/strict';
import test from 'node:test';
import {SpreadsheetTableSections,spreadsheetColumnName,spreadsheetHeaderRange,spreadsheetDisplayCell} from '../dist/index.js';

const e=React.createElement;
const fixture={
 rowCount:50_000,columnCount:256,viewportHeight:350,scrollTop:800_000,
 frozenRows:1,frozenColumns:1,overscan:4,
 getCell:(r,c)=>({text:r+','+c}),
};
function render(props={}){return renderToStaticMarkup(e('table',null,e(SpreadsheetTableSections,{...fixture,...props})));}
test('renders Excel column names',()=>{
 assert.equal(spreadsheetColumnName(0),'A');
 assert.equal(spreadsheetColumnName(25),'Z');
 assert.equal(spreadsheetColumnName(26),'AA');
 assert.equal(spreadsheetColumnName(255),'IV');
});
test('large scroll windows retain frozen rows and bound the mounted cells',()=>{
 const html=render({selection:{firstRow:32_000,lastRow:32_001,firstColumn:0,lastColumn:1},active:{row:32_000,column:1}});
 assert.match(html,/data-row="0"/);
 assert.match(html,/aria-selected="true" data-r="32000" data-c="1" class="[^"]*cur/);
 assert.doesNotMatch(html,/data-row="1000"/);
 assert.ok((html.match(/data-r="/g)||[]).length < 7500);
});
test('filtered indices and merged spans use actual remaining rows',()=>{
 const html=render({columnCount:5,scrollTop:0,visibleRows:[0,2,4,6,8,10],merges:[{firstRow:2,lastRow:6,firstColumn:1,lastColumn:3}]});
 assert.doesNotMatch(html,/data-row="3"/);
 assert.match(html,/data-r="2" data-c="1" [^>]*rowspan="3" colspan="3"/i);
 assert.doesNotMatch(html,/data-r="4" data-c="2"/);
 assert.match(html,/data-row="8"/);
});

test('selected frozen cells keep sticky positioning and use a selection background',()=>{
 const html=render({scrollTop:0,columnCount:4,selection:{firstRow:0,lastRow:1,firstColumn:0,lastColumn:1}});
 assert.match(html,/aria-selected="true" data-r="0" data-c="0"[^>]*position:sticky[^>]*background:var\(--di-sheet-selection/);
 assert.match(html,/aria-selected="true" data-r="1" data-c="0"[^>]*position:sticky[^>]*background:var\(--di-sheet-selection/);
 assert.match(html,/aria-selected="true" data-r="1" data-c="1"[^>]*class="di-spreadsheet-cell sel"/);
 assert.doesNotMatch(html,/aria-selected="false" data-r="0" data-c="2"[^>]*background:var\(--di-sheet-selection/);
});

test('logical header ranges are bounded and independent of the render window',()=>{
 const r=(t)=>spreadsheetHeaderRange(t,1_048_576,16384);
 assert.deepEqual(r({kind:'sheet'}),{firstRow:0,lastRow:1048575,firstColumn:0,lastColumn:16383});
 assert.deepEqual(r({kind:'column',index:2}),{firstRow:0,lastRow:1048575,firstColumn:2,lastColumn:2});
 assert.deepEqual(r({kind:'row',index:73}),{firstRow:73,lastRow:73,firstColumn:0,lastColumn:16383});
 assert.equal(r({kind:'row',index:-1}),undefined);
 assert.equal(r({kind:'column',index:16384}),undefined);
 assert.equal(spreadsheetHeaderRange({kind:'sheet'},0,10),undefined);
});
test('named header controls opt in; a full logical selection does not mount hidden cells',()=>{
 const range=spreadsheetHeaderRange({kind:'sheet'},50_000,256);
 const html=render({selection:range,onHeaderSelect:()=>{}});
 assert.match(html,/aria-label="Select entire sheet" aria-pressed="true"/);
 assert.match(html,/aria-label="Select column IV" aria-pressed="true"/);
 assert.match(html,/aria-label="Select row 32001" aria-pressed="true"/);
 assert.doesNotMatch(html,/aria-label="Select row 50000"/);
 assert.ok((html.match(/data-r="/g)||[]).length<7500);
 assert.doesNotMatch(render(),/data-sheet-header/);
});

test('typed formats preserve raw values and provide explicit text and custom fallback',()=>{
 const at={row:3,column:2},date=new Date(Date.UTC(2026,0,15)),v={value:1250.5,format:{kind:"currency",currency:"USD",locale:"en-US"}};
 assert.equal(spreadsheetDisplayCell(v,at),"$1,250.50");
 assert.equal(v.value,1250.5);
 assert.equal(spreadsheetDisplayCell({value:.237,format:{kind:"percent",locale:"en-US",digits:1}},at),"23.7%");
 assert.equal(spreadsheetDisplayCell({value:date,format:{kind:"date",locale:"en-US"}},at),"Jan 15, 2026");
 assert.equal(date.toISOString(),"2026-01-15T00:00:00.000Z");
 assert.equal(spreadsheetDisplayCell({value:8,text:"explicit",format:{kind:"custom",name:"fixture"}},at,()=>{throw Error("not called");}),"explicit");
 assert.equal(spreadsheetDisplayCell(v,at,(raw,meta,where)=>where===at?meta.kind+":"+raw:undefined),"currency:1250.5");
 assert.equal(spreadsheetDisplayCell({...v,format:{kind:"currency",currency:"?"}},at),"1250.5");
 assert.equal(spreadsheetDisplayCell({value:8,format:{kind:"custom",name:"fixture"}},at,()=>undefined),"8");
});
