import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {test} from "node:test";
import assert from "node:assert/strict";
import {DataGrid,parseGridDraft} from "../dist/DataGrid.js";

const props={label:"Assets",rows:[{id:"a7",name:"Brick",amount:0}],
  getRowId:row=>row.id,getRowLabel:row=>row.name,columns:[
    {id:"name",label:"Name",getValue:row=>row.name},
    {id:"amount",label:"Amount",editor:"number",getValue:row=>row.amount}
  ]};

test("labels native data table headers and only exposes editable cells",()=>{
  const html=renderToStaticMarkup(React.createElement(DataGrid,{...props,onCellChange:()=>{}}));
  assert.match(html,/<caption>Assets<\/caption>/);
  assert.match(html,/<th scope="col">Amount<\/th>/);
  assert.match(html,/aria-label="Edit Amount, Brick: 0">0<\/button>/);
  assert.doesNotMatch(html,/Edit Name/);
});

test("without a change callback the same rows remain read-only",()=>{
  const html=renderToStaticMarkup(React.createElement(DataGrid,props));
  assert.doesNotMatch(html,/<button/);
  assert.match(html,/>0<\/td>/);
});

test("empty table renders a message spanning its columns",()=>{
  const html=renderToStaticMarkup(React.createElement(DataGrid,{...props,rows:[],emptyMessage:"No assets"}));
  assert.match(html,/<td colSpan="2">No assets<\/td>/);
});

test("numeric edits use finite decimal values without coercing invalid or blank entries",()=>{
  for(const value of ["","  ","invalid","0x10","NaN","Infinity","1e999"]){
    assert.equal(parseGridDraft("number",value),undefined);
  }
  assert.equal(parseGridDraft("number"," .5 "),.5);
  assert.equal(parseGridDraft("number","-0.5e2"),-50);
  assert.equal(parseGridDraft("text"," hello ")," hello ");
});
