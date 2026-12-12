import test from "node:test";
import assert from "node:assert/strict";
import {createElement as h} from "react";
import {renderToStaticMarkup as html} from "react-dom/server";
import {GlassPanel} from "../dist/index.js";

test("names a semantic section and keeps native actions in their own lane",()=>{
  const s=html(h(GlassPanel,{heading:"Field notes",headingLevel:3,description:"Read notes",actions:h("button",{type:"button"},"Review")},"Content"));
  assert.match(s,/<section [^>]*aria-labelledby="([^"]+)"/);
  const heading=s.match(/aria-labelledby="([^"]+)"/)[1],details=s.match(/aria-describedby="([^"]+)"/)[1];
  assert.ok(s.includes('<h3 id="'+heading+'">Field notes</h3>'));
  assert.ok(s.includes('id="'+details+'"'));
  assert.ok(s.includes('<button type="button">Review</button>'));
  assert.ok(!s.includes('aria-modal')&&!s.includes('tabindex')&&!s.includes('dialog'));
});
test("optional controls affect styling without adding interactive elements",()=>{
  const s=html(h(GlassPanel,{heading:"Note",as:"article",theme:"light",tone:"warm",glow:true,translucent:false}));
  assert.match(s,/<article /);
  assert.ok(s.includes('data-glass-theme="light"')&&s.includes('data-glass-tone="warm"')&&s.includes('data-glass-glow="true"'));
  assert.ok(!s.includes("data-glass-translucent")&&!s.includes("aria-describedby")&&!s.includes("button"));
  assert.match(html(h(GlassPanel,{heading:"Default"})),/data-glass-translucent="true"/);
});
