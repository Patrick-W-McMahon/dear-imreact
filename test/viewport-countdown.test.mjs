import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {test} from "node:test";
import assert from "node:assert/strict";
import {PanZoomViewport, zoomViewport, CountdownDisplay, formatCountdown, getCountdownParts} from "../dist/index.js";

test("zoom keeps the world point at the same screen position", () => {
  const view = {x:20,y:10,zoom:2};
  const next = zoomViewport(view,4,100,50);
  assert.deepEqual(next,{x:-60,y:-30,zoom:4});
  assert.equal((100-view.x)/view.zoom, (100-next.x)/next.zoom);
  assert.equal((50-view.y)/view.zoom, (50-next.y)/next.zoom);
});

test("viewport renders arbitrary children without taking over interactions", () => {
  const markup = renderToStaticMarkup(createElement(PanZoomViewport,{label:"Map",value:{x:8,y:13,zoom:2},controls:false},
    createElement("button",{type:"button"},"Select room")));
  assert.match(markup,/translate\(8px, 13px\) scale\(2\)/);
  assert.match(markup,/aria-label="Map canvas"/);
  assert.match(markup,/Select room/);
  assert.doesNotMatch(markup,/Zoom in/);
});

test("countdown rounds up until finished and formats hours without wrapping", () => {
  assert.equal(formatCountdown(getCountdownParts(1)), "00:01");
  assert.equal(formatCountdown(getCountdownParts(-4100)), "00:00");
  assert.equal(formatCountdown(getCountdownParts(90061000)), "25:01:01");
  assert.equal(formatCountdown(getCountdownParts(0), true), "00:00:00");
  assert.equal(getCountdownParts(Infinity).totalSeconds, 0);
});

test("countdown can render a custom finished display without controls", () => {
  const markup = renderToStaticMarkup(createElement(CountdownDisplay,{label:"Time remaining",remainingMs:0,
    render:({totalSeconds})=>totalSeconds ? "Running" : "Ready"}));
  assert.match(markup,/role="timer"/);
  assert.match(markup,/data-finished="true"/);
  assert.match(markup,/>Ready<\/span>/);
  assert.doesNotMatch(markup,/<button/);
});
