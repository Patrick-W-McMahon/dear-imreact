import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import assert from 'node:assert/strict';
import test from 'node:test';
import {SpreadsheetTableSections,spreadsheetColumnName} from '../dist/index.js';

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
