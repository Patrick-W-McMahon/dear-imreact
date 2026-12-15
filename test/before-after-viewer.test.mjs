import {test} from "node:test";
import assert from "node:assert/strict";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {BeforeAfterViewer} from "../dist/index.js";
import {normalizeComparisonPosition,comparisonPositionAt} from "../dist/BeforeAfterViewer.js";

test("comparison maps pointer coordinates into an integer clamped percentage", () => {
  for (const [input, expected] of [[-3,0],[0,0],[49.7,50],[100,100],[150,100],[NaN,50]]) {
    assert.equal(normalizeComparisonPosition(input),expected);
  }
  assert.equal(comparisonPositionAt(60,10,200,50),25);
  assert.equal(comparisonPositionAt(9,10,200,50),0);
  assert.equal(comparisonPositionAt(300,10,200,50),100);
  assert.equal(comparisonPositionAt(60,10,0,20),20);
});

test("renders aligned host layers and a native keyboard slider with truthful split text", () => {
  const markup = renderToStaticMarkup(React.createElement(BeforeAfterViewer, {
    before:"Source pixels", after:"Edited pixels", label:"Compare proof", beforeLabel:"Proof", afterLabel:"Edit", position:24,
  }));
  assert.match(markup,/Source pixels/);
  assert.match(markup,/Edited pixels/);
  assert.match(markup,/clip-path:inset\(0 76% 0 0\)/);
  assert.match(markup,/<input[^>]+type="range"[^>]+min="0"[^>]+max="100"[^>]+step="1"/);
  assert.match(markup,/aria-valuetext="Proof 24%, Edit 76%"/);
  assert.match(markup,/aria-label="Compare proof"/);
});

test("uses uncontrolled default split and hides the fully clipped label at the ends", () => {
  const markup = renderToStaticMarkup(React.createElement(BeforeAfterViewer, {before:"A", after:"B", defaultPosition:110}));
  assert.match(markup,/aria-valuetext="Before 100%, After 0%"/);
  assert.match(markup,/di-before-after__label--after" hidden=""/);
});
