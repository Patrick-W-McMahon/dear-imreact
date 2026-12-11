import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {test} from "node:test";
import assert from "node:assert/strict";
import {Combobox,filterComboboxOptions,SchemaForm} from "../dist/index.js";

const options=[
  {value:"a",label:"Ápple"},
  {value:"b",label:"Banana",disabled:true},
  {value:"c",label:"Pineapple"},
];

test("searches labels case- and accent-insensitively and preserves source order",()=>{
  assert.deepEqual(filterComboboxOptions(options," APPLE ").map(option=>option.value),["a","c"]);
  assert.deepEqual(filterComboboxOptions(options,"nothing"),[]);
  assert.equal(filterComboboxOptions(options," "),options);
});

test("closed combobox exposes the selected label without rendering its popup",()=>{
  const html=renderToStaticMarkup(React.createElement(Combobox,{
    label:"Fruit",options,value:"a",onChange:()=>{},disabled:true,
  }));
  assert.match(html,/role="combobox"/);
  assert.match(html,/aria-label="Fruit"/);
  assert.match(html,/aria-expanded="false"/);
  assert.match(html,/disabled=""/);
  assert.match(html,/value="Ápple"/);
  assert.doesNotMatch(html,/role="listbox"/);
});

test("Schema Form associates a combobox with its label and help text",()=>{
  const html=renderToStaticMarkup(React.createElement(SchemaForm,{
    label:"Delivery", values:{fruit:"c"}, onChange:()=>{},
    sections:[{id:"general",fields:[{type:"text",control:"combobox",name:"fruit",
      label:"Fruit",description:"Choose a fruit",options}]}],
  }));
  const field=html.match(/<input[^>]*role="combobox"[^>]*>/)?.[0];
  assert.ok(field);
  const id=field.match(/ id="([^"]+)"/)?.[1];
  const help=field.match(/ aria-describedby="([^"]+)"/)?.[1];
  assert.ok(id&&help);
  assert.ok(html.includes('for="'+id+'"'));
  assert.ok(html.includes('id="'+help+'">Choose a fruit'));
  assert.match(field,/value="Pineapple"/);
});