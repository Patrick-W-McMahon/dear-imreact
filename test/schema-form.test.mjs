import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {test} from "node:test";
import assert from "node:assert/strict";
import {NumberDial, NumberInput, NumberScrub, NumberSlider, SchemaForm} from "../dist/index.js";

test("Schema Form labels controls, shows hints, and delegates custom widgets", () => {
  const sections = [{id: "general", label: "Light", fields: [
    {name: "plain", label: "Offset", type: "number"},
    {name: "gain", label: "Gain", type: "number", control: "slider", min: 0, max: 100},
    {name: "pan", label: "Pan", type: "number", control: "scrub"},
    {name: "angle", label: "Angle", type: "number", control: "dial", min: 0, max: 360, description: "Drag to adjust"},
    {name: "tags", label: "Tags", type: "custom", render: ({values, disabled}) => (
      createElement("button", {type: "button", disabled}, values.tags[0])
    )},
  ]}];
  const html = renderToStaticMarkup(createElement(SchemaForm, {
    label: "Settings", sections, values: {plain: 3, gain: 5, pan: 1, angle: 90, tags: ["Existing"]},
    onChange() {}, disabled: true,
  }));
  assert.match(html, /aria-label="Settings"/);
  assert.match(html, /<fieldset[^>]+disabled/);
  assert.match(html, /<label[^>]+for="([^"]+)-angle">Angle<\/label>/);
  assert.match(html, /aria-describedby="[^"]+-angle-hint"/);
  assert.match(html, /type="button" disabled="">Existing/);
  for (const control of ["slider", "scrub", "dial"]) assert.match(html, new RegExp("di-number-" + control));
});

test("numeric controls can be used without a Schema Form", () => {
  for (const Control of [NumberDial, NumberInput, NumberScrub, NumberSlider]) {
    const html = renderToStaticMarkup(createElement(Control, {
      "aria-label": "Amount", value: 42, min: 0, max: 100, onChange() {},
    }));
    assert.match(html, /aria-label="Amount"/);
    assert.match(html, /value="42"/);
  }
});
test("optional disclosure uses Collapsible Panel and keeps fields mounted", () => {
  const html = renderToStaticMarkup(createElement(SchemaForm, {
    label: "Profile",
    sections: [{id: "advanced", label: "Advanced properties", disclosure: {defaultOpen: false},
      fields: [{type: "text", name: "notes", label: "Notes"}]}],
    values: {notes: "Keep me"}, onChange() {},
  }));
  assert.match(html, /class="di-panel"/);
  assert.match(html, /aria-expanded="false"/);
  assert.match(html, /class="di-panel-body"[^>]+hidden/);
  assert.match(html, /value="Keep me"/);
});
