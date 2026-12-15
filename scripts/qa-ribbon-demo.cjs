'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{spawn}=require('node:child_process'),{pathToFileURL}=require('node:url');
const file=path.resolve(__dirname,'../demo-dist/index.html'),chrome=process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe';
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function until(f){for(let i=0;i<140;i++){try{const x=await f();if(x)return x;}catch{}await wait(45);}throw Error('Demo timeout');}
async function run(){
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'dear-ribbon-'));
 const proc=spawn(chrome,['--headless=new','--disable-extensions','--disable-gpu','--disable-background-networking','--remote-debugging-address=127.0.0.1','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{windowsHide:true,stdio:'ignore'});
 let ws,send;
 try{
  const port=await until(()=>fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split('\n')[0]);
  const tabs=await until(async()=>(await (await fetch('http://127.0.0.1:'+port+'/json/list')).json()).find(x=>x.type==='page'));
  ws=new WebSocket(tabs.webSocketDebuggerUrl);await new Promise((ok,no)=>{ws.addEventListener('open',ok,{once:true});ws.addEventListener('error',no,{once:true});});
  let i=0;const queue=new Map(),errors=[];
  ws.addEventListener('message',e=>{const x=JSON.parse(e.data),r=queue.get(x.id);if(x.method==='Runtime.exceptionThrown')errors.push(x.params.exceptionDetails.exception?.description||x.params.exceptionDetails.text);if(!r)return;queue.delete(x.id);clearTimeout(r.timer);if(x.error)r.no(Error(x.error.message));else r.ok(x.result);});
  send=(method,params={})=>new Promise((ok,no)=>{const id=++i,timer=setTimeout(()=>no(Error(method)),3200);queue.set(id,{ok,no,timer});ws.send(JSON.stringify({id,method,params}));});
  const val=async expression=>{const x=await send('Runtime.evaluate',{expression,returnByValue:true});if(x.exceptionDetails)throw Error(x.exceptionDetails.exception?.description);return x.result.value;};
  await send('Runtime.enable');await send('Page.enable');await send('Page.bringToFront');await send('Emulation.setFocusEmulationEnabled',{enabled:true});await send('Network.enable');
  await send('Network.setBlockedURLs',{urls:['http://*','https://*','ws://*','wss://*']});
  const key=async(key,num,text)=>{await send('Input.dispatchKeyEvent',{type:'keyDown',key,code:key,windowsVirtualKeyCode:num,...(text?{text}:{})});await send('Input.dispatchKeyEvent',{type:'keyUp',key,code:key,windowsVirtualKeyCode:num});await wait(35);};

  for(const width of [1280,510]){
   await send('Emulation.setDeviceMetricsOverride',{width,height:850,deviceScaleFactor:1,mobile:false});
   await send('Page.navigate',{url:pathToFileURL(file).href+'?w='+width+'#ribbon'});
   await until(()=>val("!!document.querySelector('[aria-label=\"Studio ribbon\"]')"));
   await val(`window.T={
     r:document.querySelector('[aria-label="Studio ribbon"]').closest('.di-ribbon'),
     b:text=>[...T.r.querySelectorAll('button')].find(b=>(b.classList.contains("di-ribbon-command") ? b.lastElementChild.textContent : b.textContent).trim()===text),
     p:()=>T.r.querySelector('[role=tabpanel]:not([hidden])'),
     s:()=>T.r.parentElement.querySelector('[role=status]').textContent};true`);
   let n=0;const ok=async (e,label)=>{if(!await val(e))throw Error(width+': '+label);n++;};
   await ok("document.querySelector('[aria-label=\"Document ribbon\"]')!==null",'original example preserved');
   await ok("T.r.querySelector('[role=menubar]').parentElement!==T.r.querySelector('[role=tablist]') && T.b('Design').getAttribute('aria-selected')==='true'",'separate File dropdown and tabs');
   await ok("getComputedStyle(T.p().querySelector('[data-rows=\"3\"]')).gridTemplateRows.split(' ').length===3&&getComputedStyle(T.p().querySelector('[data-rows=\"2\"]')).gridTemplateRows.split(' ').length===2",'both grid sizes');
   await ok("T.b('Select').offsetHeight>T.b('Brush').offsetHeight*2&&T.b('Align').offsetHeight>T.b('Bring forward').offsetHeight",'large tiles span their compact rows');
   await ok("T.b('Redo').disabled&&T.p().getBoundingClientRect().right<=innerWidth",'disabled action and viewport containment');
   if(width===510){
    await ok("T.p().scrollWidth>T.p().clientWidth",'internal overflow at compact width');
    await val("T.b('Undo').focus()");await wait(110);
    await ok("T.p().scrollLeft>0&&document.activeElement===T.b('Undo')",'keyboard focus scrolls to an offscreen command');
   }
   await val("T.b('File').focus()");await key('ArrowDown',40);await key('Escape',27);
   await ok("document.activeElement===T.b('File')&&T.b('File').getAttribute('aria-expanded')==='false'",'menu dismissal restores trigger');
   await key('ArrowDown',40);await key('ArrowDown',40);await key('Enter',13,'\r');
   await ok("T.s()==='Open project selected.'",'keyboard menu invocation');
   await val("T.b('Design').focus()");await key('ArrowRight',39);
   await ok("document.activeElement===T.b('View')&&T.b('View').getAttribute('aria-selected')==='true'&&!T.b('Fit canvas').closest('[role=tabpanel]').hidden",'keyboard tab navigation');
   await val("T.b('Guides').focus()");await key('Enter',13,'\r');
   await ok("T.b('Guides').getAttribute('aria-pressed')==='false'&&T.s()==='Guides hidden.'",'pressed toggle updates');
   await val("T.r.style.setProperty('--di-surface','#e2edfa');T.r.style.setProperty('--di-text','#172946');T.r.style.setProperty('--di-ribbon-primary-icon-size','28px')");
   await ok("getComputedStyle(T.r).backgroundColor==='rgb(226, 237, 250)'&&getComputedStyle(T.b('File')).color==='rgb(23, 41, 70)'&&getComputedStyle(T.b('Fit canvas').firstChild).fontSize==='28px'",'theme and sizing tokens propagate');
   console.log(width+' PASS '+n);
  }

  await send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
  await send('Page.navigate',{url:pathToFileURL(file).href+'?responsive=1#ribbon'});
  await until(()=>val("!!document.querySelector('[aria-label=\"Responsive ribbon\"]')"));
  await val(`window.R={
    root:document.querySelector('[aria-label="Responsive ribbon"]').closest('.di-ribbon'),
    button:label=>[...R.root.querySelectorAll('button')].find(b=>(b.classList.contains("di-ribbon-command")?b.lastElementChild.textContent:b.textContent).trim()===label),
    panel:()=>R.root.querySelector('[role=tabpanel]:not([hidden])'),
    more:()=>R.panel().querySelector('.di-ribbon-more:not([data-ribbon-overflow-hidden]) .di-menu-trigger'),
    outer:()=>R.root.parentElement,
    status:()=>R.root.parentElement.parentElement.querySelector('[role=status]').textContent,
    options:()=>Array.from(R.panel().querySelectorAll('.di-menu-popup:not([hidden]) [role^="menuitem"]'))
  };true`);
  await until(()=>val("!!R.more()"));
  await val("R.more().focus()");
  await key('ArrowDown',40);
  await until(()=>val("R.options().length>0"));
  const names=await val("R.options().map(e=>e.textContent.trim())");
  if(!names.some(n=>n.includes('Undo'))||!names.some(n=>n.includes('Redo')))throw Error('History group missing from More');
  if(!await val("R.options().some(e=>e.textContent.includes('Redo')&&e.getAttribute('aria-disabled')==='true')"))throw Error('Disabled state lost');
  if(!await val("R.options().some(e=>e.querySelector('.di-menu-icon'))"))throw Error('Overflow icon not retained');
  await val("R.options().find(e=>e.textContent.includes('Redo')).focus()");
  await key('Enter',13,'\r');
  if(!await val("R.options().length>0&&R.status()==='Ready to edit.'"))throw Error('Disabled More action was invoked');
  await val("R.options().find(e=>e.textContent.includes('Undo')).focus()");
  await key('Enter',13,'\r');
  if(!await val("R.status()==='Undo selected.'&&document.activeElement===R.more()"))throw Error('More action did not restore focus');
  await val("R.outer().style.maxWidth='none'");
  await until(()=>val("!R.more()&&document.activeElement===R.button('Design')"));
  if(!await val("Array.from(R.panel().querySelectorAll('[data-ribbon-measured]:not([data-ribbon-overflow-hidden])')).length===3"))throw Error('Expanded ribbon did not restore all groups');
  await val("R.button('Undo').focus();R.outer().style.maxWidth='420px'");
  await until(()=>val("!!R.more()&&document.activeElement===R.more()"));
  await send('Emulation.setDeviceMetricsOverride',{width:500,height:900,deviceScaleFactor:1,mobile:false});
  await val("R.button('View').click()");
  await until(()=>val("!!R.more()||!!R.button('Guides')"));
  await val("R.outer().style.maxWidth='180px'");
  await until(()=>val("!!R.more()"));
  await val("R.more().focus()");
  await key('ArrowDown',40);
  await until(()=>val("R.options().some(e=>e.textContent.includes('Guides')&&e.getAttribute('aria-checked')==='true')"));
  await val("R.options().find(e=>e.textContent.includes('Guides')).focus()");
  await key('Enter',13,'\r');
  if(!await val("R.status()==='Guides hidden.'"))throw Error('Responsive pressed action did not invoke its handler');
  console.log('Responsive More PASS: measured narrow/wide rail, groups, icons, disabled/pressed commands, keyboard, focus, resize.');
  if(errors.length)throw Error(errors.join('\n'));
 }finally{if(send)await Promise.race([send('Browser.close').catch(()=>{}),wait(100)]);if(ws)ws.close();proc.kill();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
