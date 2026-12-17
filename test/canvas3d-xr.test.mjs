import test from "node:test";
import assert from "node:assert/strict";
import {supportsCanvas3DVR, createCanvas3DXR} from "../demo/canvas3d-xr.mjs";

function fixture() {
  const log = [];
  const session = new EventTarget();
  session.end = async () => session.dispatchEvent(new Event("end"));
  const xr = {requestSession: async mode => {log.push(mode); return session;}};
  const frame = () => {};
  const renderer = {
    xr:{enabled:false, setSession: async s => log.push(s), setReferenceSpaceType: type => log.push(type)},
    setAnimationLoop: f => log.push(f)
  };
  const adapter = createCanvas3DXR({xr,renderer,frame,prepare:()=>log.push("prepare"),restore:()=>log.push("restore")});
  return {xr,renderer,session,frame,adapter,log};
}

test("immersive VR is hidden for missing, unsupported, or denied capability", async () => {
  assert.equal(await supportsCanvas3DVR(undefined), false);
  assert.equal(await supportsCanvas3DVR({isSessionSupported: async () => false}), false);
  assert.equal(await supportsCanvas3DVR({isSessionSupported: async () => {throw Error("denied");}}), false);
  assert.equal(await supportsCanvas3DVR({isSessionSupported: async mode => mode === "immersive-vr"}), true);
});

test("one session owns the render loop and ending restores desktop", async () => {
  const f=fixture();
  const enter=f.adapter.enter();
  assert.equal(await f.adapter.enter(),false);
  assert.equal(await enter,true);
  assert.equal(f.renderer.xr.enabled,true);
  assert.deepEqual(f.log,["immersive-vr","prepare","local",f.session,f.frame]);
  await f.session.end();
  assert.equal(f.renderer.xr.enabled,false);
  assert.deepEqual(f.log.slice(-2),[null,"restore"]);
  await f.adapter.dispose();
  assert.equal(await f.adapter.enter(),false);
});

test("session attach failure ends session and rolls back", async () => {
  const f=fixture();
  f.renderer.xr.setSession=async()=>{throw Error("attach failed");};
  await assert.rejects(f.adapter.enter(),/attach failed/);
  assert.equal(f.renderer.xr.enabled,false);
  assert.deepEqual(f.log.slice(-2),[null,"restore"]);
});

test("disposing while permission is pending ends the late session without starting it", async () => {
  const f=fixture();
  let grant, ended=false;
  f.xr.requestSession=()=>new Promise(r=>{grant=r;});
  f.session.addEventListener("end",()=>{ended=true;});
  const entering=f.adapter.enter();
  await f.adapter.dispose();
  grant(f.session);
  assert.equal(await entering,false);
  assert.equal(ended,true);
  assert.deepEqual(f.log,[]);
});
