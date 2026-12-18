'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{spawn}=require('node:child_process'),{pathToFileURL}=require('node:url');
const file=path.resolve(__dirname,'../demo-dist/index.html'),chrome=process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe';
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function until(f){for(let i=0;i<140;i++){try{const x=await f();if(x)return x;}catch{}await wait(45);}throw Error('Demo timeout');}
async function run(){
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'deer-split-view-'));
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


  const check=(name,expr)=>until(()=>val("Boolean("+expr+")")).catch(()=>{throw Error(name);});
  await send('Emulation.setDeviceMetricsOverride',{width:1600,height:900,deviceScaleFactor:1,mobile:false});
  await send('Page.navigate',{url:pathToFileURL(file).href+'#adaptive-split-view'});
  await until(()=>val("Boolean(document.querySelector('.di-adaptive-split-view'))"));
  await val(`window.S={root:document.querySelector('.di-adaptive-split-view')};S.panes=[...S.root.querySelectorAll('section')];S.buttons=[...S.root.querySelectorAll('button')];S.field=S.root.querySelector('textarea');true;`);
  await check('desktop side by side', 'S.root.dataset.layout==="wide" && S.panes[0].offsetTop===S.panes[1].offsetTop && S.panes[1].offsetLeft>S.panes[0].offsetLeft');
  await val("S.root.style.inlineSize='750px'");
  await check('tablet split in a narrower host', 'S.root.dataset.layout==="tablet" && S.panes[1].offsetWidth>S.panes[0].offsetWidth && S.panes.every(x=>!x.hidden)');
  await val("S.root.style.removeProperty('inline-size')");
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:850,deviceScaleFactor:1,mobile:false});
  await check('phone switcher and hidden inactive pane', 'S.root.dataset.layout==="compact" && S.panes[1].hidden && !S.panes[0].hidden && S.buttons[0].getAttribute("aria-pressed")==="true"');
  await val("S.buttons[1].focus()");
  await key('Enter',13,'\r');
  await check('keyboard activates draft', '!S.panes[1].hidden && S.panes[0].hidden && S.buttons[1].getAttribute("aria-pressed")==="true" && document.activeElement===S.buttons[1]');
  await val("S.field.focus()");
  await send('Input.insertText',{text:'Keep this unsaved note'});
  await check('typed text entered', 'S.field.value==="Keep this unsaved note"');
  await val("S.buttons[0].click();");
  await check('draft hidden, not detached', 'S.panes[1].hidden && S.field.isConnected');
  await val("S.buttons[1].click();");
  await check('same node and unsaved text restored', '!S.panes[1].hidden && S.root.querySelector("textarea")===S.field && S.field.value==="Keep this unsaved note" && S.root.scrollWidth<=S.root.clientWidth+1');
  await send('Emulation.setDeviceMetricsOverride',{width:1600,height:900,deviceScaleFactor:1,mobile:false});
  await check('both panes restored without losing content', 'S.root.dataset.layout==="wide" && S.panes.every(x=>!x.hidden) && S.field.value==="Keep this unsaved note"');
  console.log('PASS catalog entry: desktop, tablet, phone, genuine keyboard activation, mounted state and unsaved edits preserved');

  if(errors.length)throw Error(errors.join('\n'));
 }finally{if(send)await Promise.race([send('Browser.close').catch(()=>{}),wait(100)]);if(ws)ws.close();proc.kill();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
