import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import { Canvas3D, canvas3DView, resolveCanvas3DCamera, canvas3DPixelRatio } from "../dist/Canvas3D.js";

test("camera matches SkyNet's neutral, turn, zoom and fly framing", () => {
  const normal = resolveCanvas3DCamera({}, [1,2,3], 4, 1.5);
  assert.deepEqual(normal.position,[1,2,7]);
  assert.deepEqual(normal.target,[1,2,3]);
  const moved = resolveCanvas3DCamera({yaw:90,zoom:2,z:1}, [1,2,3], 4, 1);
  assert.ok(Math.abs(moved.position[0]-1)<1e-9);
  assert.ok(Math.abs(moved.target[0]+1)<1e-9);
  assert.deepEqual([canvas3DView({pitch:300,zoom:Infinity}).pitch,canvas3DView({zoom:Infinity}).zoom],[89,1]);
});

test("optional tools and their content are absent when disabled", () => {
  const props={label:"Model",createRenderer:()=>{throw new Error("SSR should not mount renderer");},
    inspector:"Mesh Inspector",annotations:"Hotspot",animation:"Animation clips"};
  const full=renderToStaticMarkup(React.createElement(Canvas3D,props));
  assert.match(full,/Mesh Inspector.*Animation clips/);
  const compact=renderToStaticMarkup(React.createElement(Canvas3D,{...props,
    features:{inspector:false,annotations:false,animation:false,fullscreen:false,lighting:false,grid:false,spin:false,fly:false}}));
  assert.match(compact,/Reset view/);
  assert.doesNotMatch(compact,/Mesh Inspector|Hotspot|Animation clips|Fullscreen|Turntable|Free camera|Grid|Light/);
});


test("quality is bounded by pixel count and hardware density",()=>{
  assert.equal(canvas3DPixelRatio("high",800,600,2.5),2.5);
  assert.equal(canvas3DPixelRatio("performance",800,600,3),1);
  const d=canvas3DPixelRatio("high",3840,2160,3);
  assert.ok(d*d*3840*2160<8_000_001);
});

test("viewer tools opt out independently and VR requires a host capability",()=>{
  const p={label:"Example",createRenderer:()=>{throw Error("SSR");}};
  const base=renderToStaticMarkup(React.createElement(Canvas3D,p));
  assert.match(base,/di-canvas3d-stage.*di-canvas3d-overlay.*Viewer settings.*Help.*Theater mode.*Fullscreen/);
  assert.doesNotMatch(base,/View in VR/);
  const vr=renderToStaticMarkup(React.createElement(Canvas3D,{...p,onEnterVR:()=>{}}));
  assert.match(vr,/View in VR/);
  const hidden=renderToStaticMarkup(React.createElement(Canvas3D,{...p,onEnterVR:()=>{},features:{vr:false,theater:false,settings:false,help:false}}));
  assert.doesNotMatch(hidden,/View in VR|Theater mode|Viewer settings|Help/);
});


test("embedded canvas exposes a compact toolbar or no toolbar, independently of features",()=>{
  const p={label:"Card",layout:"fill",createRenderer:()=>{throw Error("SSR");}};
  const card=renderToStaticMarkup(React.createElement(Canvas3D,p));
  assert.match(card,/data-layout="fill" data-controls="compact"/);
  assert.match(card,/di-canvas3d-compact/);
  const thumb=renderToStaticMarkup(React.createElement(Canvas3D,{...p,controls:"hidden"}));
  assert.doesNotMatch(thumb,/Reset view|Theater mode|Fullscreen|di-canvas3d-tools/);
  assert.match(thumb,/Card viewport/);
});


import {Canvas3DActions,nextCanvas3DClip} from "../dist/Canvas3DActions.js";
test("actions list is model-supplied; speed and repeat modes match viewer controls",()=>{
  const actions={clips:[{id:"wave",label:"Wave"},{id:"wave",label:"Duplicate"}],idle:true,onChange:()=>{}};
  const html=renderToStaticMarkup(React.createElement(Canvas3DActions,actions));
  assert.match(html,/aria-expanded="false".*No repeat.*Repeat once.*Repeat all.*0\.1x.*0\.5x.*1x.*2x.*Available actions.*Static Pose.*Idle.*Wave/);
  assert.doesNotMatch(html,/Duplicate/);
  const host=renderToStaticMarkup(React.createElement(Canvas3D,{label:"3D",actions,features:{animation:false},createRenderer(){throw Error("SSR");}}));
  assert.doesNotMatch(host,/Animation playback/);
});
test("repeat once replays selected clip once; repeat all cycles only named clips",()=>{
  const ids=["first","second"];
  assert.equal(nextCanvas3DClip(ids,"first","none",1),null);
  assert.equal(nextCanvas3DClip(ids,"first","once",1),"first");
  assert.equal(nextCanvas3DClip(ids,"first","once",2),null);
  assert.equal(nextCanvas3DClip(ids,"first","all",1),"second");
  assert.equal(nextCanvas3DClip(ids,"second","all",1),"first");
  assert.equal(nextCanvas3DClip(ids,"missing","all",1),null);
});


import {Canvas3DTransport,canvas3DSeek} from "../dist/Canvas3DTransport.js";
import {canvas3DSpeech} from "../dist/Canvas3D.js";
test("preview transport supplies play, seek and bounded skip controls; no controls in chat view",()=>{
  const transport={time:4,duration:7,playing:true,onPlayChange(){},onSeek(){}};
  const html=renderToStaticMarkup(React.createElement(Canvas3DTransport,transport));
  assert.match(html,/Pause.*Back 5 seconds.*Forward 5 seconds.*0:04 of 0:07/);
  assert.equal(canvas3DSeek(9,7),7);
  assert.equal(canvas3DSeek(-2,7),0);
  const avatar=renderToStaticMarkup(React.createElement(Canvas3D,{label:"Chat",controls:"hidden",transport,createRenderer(){throw Error("SSR");}}));
  assert.doesNotMatch(avatar,/Animation transport|Animation position/);
});
test("speech signals are a host input, normalized independently of transport",()=>{
  assert.deepEqual(canvas3DSpeech(),{state:"idle",level:0});
  assert.deepEqual(canvas3DSpeech({state:"speaking",level:2,bands:[-.3,.2,Infinity,1.3]}),
    {state:"speaking",level:1,bands:[0,.2,0,1]});
});


test("live avatar placement suppresses every preview widget even if supplied",()=>{
  const actions={clips:[{id:"wave",label:"Wave"}],onChange(){}};
  const transport={time:0,duration:4,playing:false,onPlayChange(){},onSeek(){}};
  const markup=renderToStaticMarkup(React.createElement(Canvas3D,{
    label:"Chat avatar",controls:"hidden",actions,transport,inspector:"Inspect mesh",
    animation:"Clip picker",annotations:"Annotation marker",avatarSignals:{speech:{state:"speaking",level:.5}},
    createRenderer(){throw Error("SSR");}}));
  assert.match(markup,/Chat avatar viewport/);
  assert.doesNotMatch(markup,/Inspect mesh|Clip picker|Annotation marker|Theater mode|Animation transport|Animation playback/);
});


test("the optional camera gizmo is opt-in and stays out of hidden viewers", () => {
  const props={label:"Example",createRenderer:()=>({update(){},dispose(){}})};
  assert.doesNotMatch(renderToStaticMarkup(React.createElement(Canvas3D,props)),/di-canvas3d-gizmo/);
  const shown=renderToStaticMarkup(React.createElement(Canvas3D,{...props,features:{gizmo:true}}));
  assert.match(shown,/aria-label="Camera axes"/);
  for(const axis of ["X","Y","Z"]) assert.ok(shown.includes("("+axis+")"));
  assert.doesNotMatch(renderToStaticMarkup(React.createElement(Canvas3D,{...props,features:{gizmo:true},controls:"hidden"})),/di-canvas3d-gizmo/);
});
