import {test} from "node:test";
import assert from "node:assert/strict";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {MediaGallery} from "../dist/index.js";

const items = [
  {id:"first", src:"/full/a.png", thumbnailSrc:"/small/a.png", label:"First landscape", alt:"A purple mountain"},
  {id:"second", src:"/full/b.png", label:"Second landscape", alt:"A copper mountain"},
];
const render = props => renderToStaticMarkup(React.createElement(MediaGallery, {
  items, selectedId:"second", label:"Preview images", onSelectionChange:()=>{}, ...props,
}));

test("controlled selection declares a current thumbnail and accessible preview", () => {
  const html = render();
  assert.match(html,/aria-label="Preview images"/);
  assert.match(html,/src="\/full\/b.png" alt="A copper mountain"/);
  assert.match(html,/aria-label="Second landscape" aria-current="true" tabindex="0"/);
  assert.match(html,/aria-label="First landscape" tabindex="-1"/);
  assert.match(html,/src="\/small\/a.png" alt=""/);
  assert.match(html,/2 \/ 2/);
});
test("stale IDs fall back to first item without changing the controlled value", () => {
  const html = render({selectedId:"removed",onSelectionChange:()=>assert.fail("no render callback")});
  assert.match(html,/src="\/full\/a.png" alt="A purple mountain"/);
  assert.match(html,/aria-label="First landscape" aria-current="true"/);
  assert.match(html,/1 \/ 2/);
});
test("empty gallery renders no interactive or media elements", () => {
  const html = render({items:[],emptyText:"No previews yet."});
  assert.match(html,/No previews yet/);
  assert.doesNotMatch(html,/<(?:button|img)\b/);
});

test("only the selected video is mounted with controls, optional poster and no autoplay", () => {
  const clips = [...items, {kind:"video",id:"clip",src:"/sample.webm",label:"Motion sample"}];
  const html = render({items:clips,selectedId:"clip"});
  assert.match(html,/<video[^>]*src="\/sample.webm"[^>]*aria-label="Motion sample"[^>]*controls=""/);
  assert.doesNotMatch(html,/autoplay|poster=""|<img[^>]*sample.webm/);
  assert.match(html,/aria-label="Next media" aria-disabled="true"/);
  assert.doesNotMatch(render({items:clips}),/<video|sample.webm/);
  assert.doesNotMatch(render({items:[{...clips[2],src:" "}],selectedId:"clip"}),/<video|src=""|aria-label="Next media"/);
});

test("only an opted-in host gets an image activation button; it starts guarded until load", () => {
  assert.doesNotMatch(render(),/Open image/);
  assert.match(render({onImageActivate:()=>{}}),/aria-label="Open image: Second landscape" aria-disabled="true"/);
});

test("storefront opts in without changing the default and keeps a live caption", () => {
  const standard=render();
  assert.doesNotMatch(standard,/data-presentation/);
  assert.match(standard,/<figcaption aria-live="polite"/);
  const storefront=render({presentation:"storefront"});
  assert.match(storefront,/data-presentation="storefront"/);
  assert.match(storefront,/<figcaption role="status" aria-live="polite" aria-atomic="true">Second landscape <span>2 \/ 2/);
  assert.match(storefront,/alt="A copper mountain"/);
  assert.match(storefront,/aria-label="Previous media"/);
  assert.match(storefront,/aria-label="Second landscape" aria-current="true" tabindex="0"/);
});
