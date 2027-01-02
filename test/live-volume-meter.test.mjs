import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {spawn} from "node:child_process";
import {fileURLToPath,pathToFileURL} from "node:url";
import {createRequire} from "node:module";
import {LiveVolumeMeter,normalizeVolumeMeterLevel,readVolumeMeterEvent} from "../dist/index.js";

const require=createRequire(import.meta.url);
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");

test("live meter normalizes readings and starts unavailable",()=>{
 assert.equal(normalizeVolumeMeterLevel(-1),0);
 assert.equal(normalizeVolumeMeterLevel(2),1);
 assert.equal(normalizeVolumeMeterLevel(.456),.46);
 for(const value of [null,undefined,NaN,Infinity,".5"])assert.equal(normalizeVolumeMeterLevel(value),null);
 assert.deepEqual(readVolumeMeterEvent(new CustomEvent("x",{detail:{level:.2,label:"Mic"}})),{level:.2,label:"Mic"});
 assert.equal(readVolumeMeterEvent(new Event("x")),null);
 const html=renderToStaticMarkup(React.createElement(LiveVolumeMeter,{eventName:"x"}));
 assert.match(html,/No reading/);
 assert.match(html,/Meter style/);
 assert.doesNotMatch(renderToStaticMarkup(React.createElement(LiveVolumeMeter,{eventName:"x",variants:[]})),/<select/);
});

const chrome=[process.env.CHROME_PATH,"/usr/bin/google-chrome","/usr/bin/chromium","/usr/bin/chromium-browser",
 "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].find(p=>p&&fs.existsSync(p));

const harness="import React from \"react\";\nimport {createRoot} from \"react-dom/client\";\nimport {flushSync} from \"react-dom\";\nimport {LiveVolumeMeter} from LIVE_PATH;\n\nconst delay=ms=>new Promise(r=>setTimeout(r,ms));\nconst assert=(v,m)=>{if(!v)throw new Error(m);};\nclass Source extends EventTarget{\n count=0;\n addEventListener(...a){this.count++;super.addEventListener(...a);}\n removeEventListener(...a){this.count--;super.removeEventListener(...a);}\n}\n(async()=>{\n const out=document.getElementById(\"result\");\n try{\n  const source=new Source(),el=document.getElementById(\"root\");\n  let root=createRoot(el);\n  let props={eventName:\"level\",source,contextKey:\"one\",staleAfterMs:250,\n   readEvent:e=>{const d=e.detail;return d&&!d.reject?{level:d.level,label:d.label}:null;}};\n  const render=next=>{props={...props,...next};flushSync(()=>root.render(React.createElement(LiveVolumeMeter,props)));};\n  const send=detail=>source.dispatchEvent(new CustomEvent(\"level\",{detail}));\n  const value=()=>el.querySelector('[role=\"meter\"]')?.getAttribute(\"aria-valuenow\")??null;\n  const until=async(fn,m)=>{for(let i=0;i<100;i++){if(fn())return;await delay(10);}throw new Error(m+\": \"+el.textContent+\" hidden=\"+document.hidden+\" subscriptions=\"+source.count);};\n\n  render({});\n  await until(()=>source.count===1,\"subscribe when visible\");\n  assert(value()===null,\"initial value\");\n  send({level:.2,label:\"Mic\"});send({level:.75,label:\"Mic\"});\n  await until(()=>value()===\"75\",\"show latest reading\");\n  assert(el.textContent.includes(\"Mic\"),\"show reading label\");\n  await until(()=>value()===null,\"expire stale reading\");\n\n  send({level:2});await until(()=>value()===\"100\",\"clamp reading\");\n  send({level:.4,reject:true});await until(()=>value()===null,\"reject filtered reading\");\n  send({level:0});await until(()=>value()===\"0\",\"preserve silence\");\n\n  render({contextKey:\"two\"});\n  assert(value()===null,\"context change clears reading\");\n  await until(()=>source.count===1,\"resubscribe after context change\");\n\n  render({enabled:false});\n  await until(()=>source.count===0,\"disabled unsubscribes\");\n  send({level:.5});await delay(50);\n  assert(value()===null,\"disabled ignores events\");\n  render({enabled:true});await until(()=>source.count===1,\"enable again\");\n\n  const select=el.querySelector(\"select\");\n  const filler=document.createElement(\"div\");filler.style.height=\"3000px\";document.body.prepend(filler);\n  el.style.marginTop=\"3000px\";window.scrollTo(0,0);\n  await until(()=>source.count===0,\"offscreen unsubscribes\");\n  el.style.marginTop=\"\";filler.remove();\n  await until(()=>source.count===1,\"visible again\");\n\n  Object.defineProperty(document,\"hidden\",{configurable:true,get:()=>true});\n  document.dispatchEvent(new Event(\"visibilitychange\"));\n  await until(()=>source.count===0,\"hidden document unsubscribes\");\n  delete document.hidden;\n  document.dispatchEvent(new Event(\"visibilitychange\"));\n  await until(()=>source.count===1,\"visible document resubscribes\");\n  assert(select===el.querySelector(\"select\"),\"selector remains\");\n\n  flushSync(()=>root.unmount());\n  assert(source.count===0,\"unmount unsubscribes\");\n\n  const stored=new Map([[\"meter\",\"segments\"]]);\n  Object.defineProperty(window,\"localStorage\",{configurable:true,value:{\n   getItem:k=>stored.get(k)??null,setItem:(k,v)=>stored.set(k,v)\n  }});\n  root=createRoot(el);\n  flushSync(()=>root.render(React.createElement(LiveVolumeMeter,{eventName:\"level\",source,storageKey:\"meter\"})));\n  await until(()=>el.querySelector(\"select\").value===\"segments\",\"restore saved style\");\n  const s=el.querySelector(\"select\");\n  s.value=\"bar\";s.dispatchEvent(new Event(\"change\",{bubbles:true}));\n  await until(()=>stored.get(\"meter\")===\"bar\",\"save selected style\");\n  flushSync(()=>root.unmount());\n\n  Object.defineProperty(window,\"localStorage\",{configurable:true,get(){throw new Error(\"blocked\");}});\n  root=createRoot(el);\n  flushSync(()=>root.render(React.createElement(LiveVolumeMeter,{eventName:\"level\",source,storageKey:\"meter\"})));\n  await delay(30);\n  assert(el.querySelector(\"select\").value===\"needle\",\"blocked storage uses default\");\n  flushSync(()=>root.unmount());\n  out.textContent=\"PASS\";\n }catch(e){out.textContent=\"FAIL \"+(e&&e.stack||e);}\n})();\n";

test("live meter subscribes, filters, expires and restores styles in a browser",{skip:chrome?false:"Chrome is not installed",timeout:60000},async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"live-volume-meter-"));
 let proc;
 try{
  let html="";
  const webpack=require("webpack");
  const entry=path.join(dir,"entry.js");
  fs.writeFileSync(entry,harness.replace("LIVE_PATH",JSON.stringify(path.join(root,"dist/LiveVolumeMeter.js"))));
  await new Promise((resolve,reject)=>{
   webpack({mode:"development",devtool:false,entry,output:{path:dir,filename:"bundle.js"},
    resolve:{modules:[path.join(root,"node_modules"),"node_modules"]}},(err,stats)=>{
     if(err||stats?.hasErrors())reject(err??new Error(stats.toString({all:false,errors:true})));else resolve();
   });
  });
  const page=path.join(dir,"index.html");
  fs.writeFileSync(page,'<!doctype html><div id="root"></div><pre id="result"></pre><script src="bundle.js"></script>');
  const delay=ms=>new Promise(r=>setTimeout(r,ms));
  let ws;
  try{
   proc=spawn(chrome,["--headless=new","--no-sandbox","--disable-gpu","--disable-background-networking",
    "--remote-debugging-port=0","--user-data-dir="+path.join(dir,"profile"),pathToFileURL(page).href],{stdio:"ignore"});
   let port=0;
   for(let n=0;n<200&&!port;n++){
    const file=path.join(dir,"profile","DevToolsActivePort");
    if(fs.existsSync(file))port=Number(fs.readFileSync(file,"utf8").split(String.fromCharCode(10))[0]);
    if(!port)await delay(50);
   }
   assert.ok(port,"Chrome did not start");
   const pages=await (await fetch("http://127.0.0.1:"+port+"/json")).json();
   const target=pages.find(p=>p.type==="page");
   assert.ok(target,"Chrome page not found");
   ws=new WebSocket(target.webSocketDebuggerUrl);
   await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject;});
   let id=0;
   const evaluate=()=>new Promise((resolve,reject)=>{
    const current=++id;
    const listener=e=>{
     const m=JSON.parse(String(e.data));
     if(m.id!==current)return;
     ws.removeEventListener("message",listener);
     if(m.error)reject(new Error(m.error.message));else resolve(m.result?.result?.value);
    };
    ws.addEventListener("message",listener);
    ws.send(JSON.stringify({id:current,method:"Runtime.evaluate",params:{expression:"document.getElementById('result')?.textContent??''",returnByValue:true}}));
   });
   let result="";
   for(let n=0;n<200&&!result;n++){result=await evaluate();if(!result)await delay(50);}
   html=String(result);
  }finally{
   try{ws?.close();}catch{}
  }
  assert.equal(html,"PASS",html.slice(0,700));
 }finally{
  if(proc&&proc.exitCode===null){
   const exited=new Promise(r=>proc.once("exit",r));
   proc.kill();
   await exited;
  }
  fs.rmSync(dir,{recursive:true,force:true,maxRetries:3});
 }
});
