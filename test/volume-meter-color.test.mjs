import {test} from "node:test";
import assert from "node:assert/strict";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {VolumeMeter} from "../dist/index.js";

test("color volume meters support both orientations and opt-in native adjustment", () => {
  for(const orientation of ["horizontal","vertical"]){
    const props={variant:"color-"+orientation, level:.5, label:"Demo volume"};
    const interactive=renderToStaticMarkup(createElement(VolumeMeter,{...props,onLevelChange:()=>{}}));
    assert.match(interactive, new RegExp('aria-orientation="'+orientation+'"'));
    assert.match(interactive, /type="range"/);
    assert.doesNotMatch(interactive, /role="meter"/);
    const passive=renderToStaticMarkup(createElement(VolumeMeter,props));
    assert.match(passive, /role="meter"/);
    assert.doesNotMatch(passive, /type="range"/);
    assert.equal((passive.match(/data-active="true"/g) ?? []).length,10);
  }
});

test("face effects are opt-in and leave the meter's reading and variant unchanged", () => {
  const original=renderToStaticMarkup(createElement(VolumeMeter,{level:.4}));
  assert.match(original,/data-volume-face="default"/);
  for(const face of ["amber","phosphor","ice","ruby","matte","plastic-black","plastic-yellow","plastic-white"]){
    const markup=renderToStaticMarkup(createElement(VolumeMeter,{variant:"needle",level:.4,face}));
    assert.match(markup,new RegExp('data-volume-face="'+face+'"'));
    assert.match(markup,/data-variant="needle"/);
    assert.match(markup,/aria-valuenow="40"/);
  }
});

test("custom face color or image overrides a preset on the face, not the housing", () => {
  const color=renderToStaticMarkup(createElement(VolumeMeter,{level:.6,face:"ice",faceColor:"#c0ffee"}));
  const graphic=renderToStaticMarkup(createElement(VolumeMeter,{level:.6,faceImage:"url(texture.svg)"}));
  assert.match(color, /class="di-volume-meter-face" style="background-color:#c0ffee;background-image:none/);
  assert.match(graphic, /class="di-volume-meter-face" style="background-image:url\(texture\.svg\)/);
  assert.match(color, /aria-valuenow="60"/);
});

test("a caller canvas sits behind decorative meter markings without replacing the slider", () => {
  const markup=renderToStaticMarkup(createElement(VolumeMeter,{
    variant:"color-vertical", level:.35, onLevelChange:()=>{},
    faceContent:createElement("canvas",{width:320,height:150})
  }));
  assert.match(markup,/data-layered="true"/);
  assert.match(markup,/class="di-volume-face-content" aria-hidden="true"><canvas width="320" height="150"/);
  assert.match(markup,/type="range"/);
});

test("the ham radio meter has a fixed scale and a traveling solid-color indicator", () => {
  const render = level=>renderToStaticMarkup(createElement(VolumeMeter,{variant:"ham-radio",level}));
  assert.match(render(.5),/class="di-ham-needle" transform="translate\(120 32\)"/);
  assert.match(render(1),/class="di-ham-needle" transform="translate\(226 32\)"/);
  assert.match(render(1),/>100<\/text>/);
  assert.match(render(1),/M0 0L-2\.2 4V22H2\.2V4Z/);
  assert.doesNotMatch(render(null),/class="di-ham-needle"/);
  assert.match(renderToStaticMarkup(createElement(VolumeMeter,{variant:"ham-radio",level:1,needleColor:"#e4556e"})),/--di-vu-pointer:#e4556e/);
});
