import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {test} from "node:test";
import assert from "node:assert/strict";
import {ColorPicker, formatColor, parsePickerColor, SchemaForm} from "../dist/index.js";

test("color picker normalizes inputs and rejects invalid formats", () => {
  assert.equal(formatColor(parsePickerColor("#00f"),"rgb"),"rgb(0, 0, 255)");
  assert.equal(formatColor(parsePickerColor("hsl(-120, 100%, 50%)"),"hex"),"#0000ff");
  assert.equal(formatColor(parsePickerColor("rgb(37, 99, 235)"),"hex"),"#2563eb");
  for(const invalid of ["url(x)","#1234","rgb(256, 0, 0)","hsl(0, 101%, 50%)"]) assert.equal(parsePickerColor(invalid),undefined);
});

test("standalone color trigger is accessible and initially closed", () => {
  const html = renderToStaticMarkup(createElement(ColorPicker,{value:"#00f",label:"Accent",onChange(){}}));
  assert.match(html, /aria-label="Accent: #0000ff"/);
  assert.match(html, /aria-haspopup="dialog"/);
  assert.match(html, /data-layout="wheel"/);
  assert.match(html, /aria-expanded="false"/);
  assert.doesNotMatch(html, /role="dialog"/);
});

test("each opt-in picker layout retains the same controlled trigger", () => {
  for (const layout of ["spectrum","square","triangle","compact"]) {
    const html = renderToStaticMarkup(createElement(ColorPicker,{layout,value:"#00f",label:"Accent",disabled:true,onChange(){}}));
    assert.ok(html.includes(`data-layout="${layout}"`));
    assert.match(html, /aria-label="Accent: #0000ff"/);
    assert.match(html, /disabled=""/);
  }
});

test("Schema Form can expose a color field with a restricted format", () => {
  const html = renderToStaticMarkup(createElement(SchemaForm, {label:"Theme", values:{accent:"#00f"},onChange(){},
    sections:[{id:"colors",fields:[{name:"accent",label:"Accent",type:"text",control:"color",formats:["rgb"],layout:"compact"}]}]}));
  assert.match(html, /aria-label="Accent: rgb\(0, 0, 255\)"/);
  assert.match(html, /data-layout="compact"/);
});
