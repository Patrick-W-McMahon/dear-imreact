import {test} from "node:test";
import assert from "node:assert/strict";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {AudioVisualizer, audioVisualizerPresets} from "../dist/index.js";

const render = props => renderToStaticMarkup(createElement(AudioVisualizer, props));

test("built-in presets accept typed audio frames and render distinct signal-dependent art", () => {
  const frame = {level:.8,spectrum:new Float32Array([.8,.2,.6]),waveform:new Float32Array([-.8,.5,-.4,.6])};
  const looks = Object.keys(audioVisualizerPresets).map(preset => {
    const active = render({preset,frame});
    assert.notEqual(active, render({preset}));
    assert.doesNotMatch(active, /NaN|Infinity/);
    return active;
  });
  assert.equal(looks.length, 15);
  assert.equal(new Set(looks).size, looks.length);
});

test("voice pulse tapers at the edges and returns to a thin line in silence", () => {
  const bars = markup => Array.from(markup.matchAll(/<rect [^>]*height="([^"]+)"/g), match => Number(match[1]));
  assert.ok(bars(render({preset:"voice-pulse"})).every(height => height === 2));
  const active = bars(render({preset:"voice-pulse",frame:{level:1,spectrum:[.75,.75]}}));
  assert.ok(active[16] > active[4] && active[4] > active[0]);
  assert.ok(Math.abs(active[4] - active[28]) < 1e-8);
});

test("consumers can plug in custom presets and opt into an accessible name", () => {
  const frame = {level:.25};
  const tree = render({label:"Signal", frame, preset: value => {
    assert.equal(value, frame);
    return createElement("circle", {cx:12,cy:5,r:4});
  }});
  assert.match(tree, /role="img" aria-label="Signal"/);
  assert.match(tree, /<circle cx="12"/);
  assert.match(render({}), /aria-hidden="true"/);
});

test("traffic bars use fixed green, yellow, and red height zones", () => {
  const quiet = render({preset:"retro-traffic",frame:{spectrum:[.45]}});
  const mid = render({preset:"retro-traffic",frame:{spectrum:[.74]}});
  const peak = render({preset:"retro-traffic",frame:{spectrum:[1]}});
  assert.match(quiet, /--di-audio-low/);
  assert.doesNotMatch(quiet, /--di-audio-mid|--di-audio-high/);
  assert.match(mid, /--di-audio-mid/);
  assert.doesNotMatch(mid, /--di-audio-high/);
  assert.match(peak, /--di-audio-high/);
  assert.doesNotMatch(render({preset:"retro-bars",frame:{spectrum:[1]}}), /--di-audio-high/);
});

test("level meter shows the host level or waveform RMS instead of separate bars", () => {
  const active = markup => (markup.match(/opacity="1"/g) ?? []).length;
  assert.equal(active(render({preset:"level-meter",frame:{waveform:[0,0]}})), 0);
  assert.equal(active(render({preset:"level-meter",frame:{level:.5}})), 18);
  assert.equal(active(render({preset:"level-meter",frame:{waveform:[.5,.5]}})), 18);
  assert.equal(active(render({preset:"level-meter",frame:{level:1}})), 36);
});


test("the vertical meter uses the same level and lights bottom to top", () => {
  const markup=render({preset:"level-meter-vertical",frame:{level:.92}});
  const bars=Array.from(markup.matchAll(/<rect x="([^"]+)" y="([^"]+)"[^>]*opacity="([^"]+)"/g));
  assert.equal(bars.length,36);
  assert.ok(bars.every(bar=>bar[1]===bars[0][1]));
  assert.ok(Number(bars[0][2])>Number(bars[35][2]));
  assert.equal(bars.filter(bar=>bar[3]==="1").length,34);
});


test("radial traffic color changes by distance from the center and preserves the original preset", () => {
  const bins = value => ({frame:{spectrum:[value]}});
  const quiet=render({preset:"radial-traffic",...bins(.4)});
  const mid=render({preset:"radial-traffic",...bins(.73)});
  const hot=render({preset:"radial-traffic",...bins(1)});
  assert.match(quiet,/--di-audio-low/); assert.doesNotMatch(quiet,/--di-audio-mid|--di-audio-high/);
  assert.match(mid,/--di-audio-mid/); assert.doesNotMatch(mid,/--di-audio-high/);
  assert.match(hot,/--di-audio-high/);
  assert.doesNotMatch(render({preset:"radial-spectrum",...bins(1)}),/--di-audio-high/);
});
