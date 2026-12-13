'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{spawn}=require('node:child_process'),{pathToFileURL}=require('node:url');
const file=path.resolve(__dirname,'../demo-dist/index.html'),chrome=process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe';
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function until(f){for(let i=0;i<140;i++){try{const x=await f();if(x)return x;}catch{}await wait(45);}throw Error('Demo timeout');}
async function run(){
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'dear-position-lock-'));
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
   await send('Page.navigate',{url:pathToFileURL(file).href+'?w='+width+'#docking'});
   await until(()=>val("!!document.querySelector('.demo-position-lock')"));
   await val(`window.T={root:document.querySelector('.demo-position-lock'),
     q:s=>T.root.querySelector(s), all:s=>[...T.root.querySelectorAll(s)],
     f:label=>T.q('[aria-label="'+label+'"]'),
     side:()=>T.q('[data-dock-stack="notes"]'),
     range:()=>T.q('[role=separator]').getAttribute('aria-valuenow'),
     lock:()=>T.q('[aria-pressed]'),
     tab:name=>T.all('[role=tab]').find(b=>b.textContent.trim()===name),
     names:()=>T.all('[data-dock-stack="editor"] [role=tab]').map(b=>b.textContent.trim()).join(',')
   };T.root.scrollIntoView({block:'center'});true`);
   let n=0;const ok=async (e,label)=>{if(!await val(e))throw Error(width+': '+label);n++;};
   const click=async e=>{await val(e+'.click();true');await wait(60);};
   const drag=async(from,to)=>{
    await val("T.root.scrollIntoView({block:'center',behavior:'instant'});true");await wait(55);
    const b=await val(`[...${from}.getClientRects()].map(r=>({x:r.x,y:r.y,w:r.width,h:r.height}))[0]`);
    const dest=await val(to);const x=Math.round(b.x+b.w/2),y=Math.round(b.y+b.h/2);
    const mouse=(type,x,y,button='none',buttons=0)=>send('Input.dispatchMouseEvent',{type,x,y,button,buttons,clickCount:1});
    await mouse('mouseMoved',x,y);await mouse('mousePressed',x,y,'left',1);
    await mouse('mouseMoved',x+6,y+8,'none',1);
    await mouse('mouseMoved',dest[0],dest[1],'none',1); await wait(80);
    await mouse('mouseReleased',dest[0],dest[1],'left');await wait(80);
   };
   const dest="(()=>{const r=T.tab('Editor').getBoundingClientRect();return [Math.round(r.left+3),Math.round(r.top+r.height/2)]})()";
   await ok("T.names()==='Editor,Preview'&&!T.side().querySelector('header').hidden",'initial two stacks and singleton tab');
   await val("T.q('[role=separator]').focus();true");await key('ArrowRight',39);
   await ok("T.range()==='66'",'unlocked keyboard resize');
   await drag("T.tab('Preview')",dest);
   await ok("T.names()==='Preview,Editor'",'trusted drag reorders tabs before lock');
   await val("T.tab('Notes').focus();true");
   await click("T.lock()");
   await ok("T.side().querySelector('header').hidden&&getComputedStyle(T.side().querySelector('header')).display==='none'&&T.side().querySelector('[role=region]').getAttribute('aria-label')==='Notes'",'lone hidden tab becomes a named visible region');
   await ok("document.activeElement===T.side().querySelector('[role=region]')",'focus remains in pane when focused tab hides');
   await ok("T.f('Float Notes')===null&&T.f('Close Preview')===null&&getComputedStyle(T.q('[role=separator]')).visibility==='hidden'",'float/close/resize unavailable while locked');
   await drag("T.tab('Preview')",dest);
   await ok("T.names()==='Preview,Editor'&&T.range()==='66'",'locked drag leaves position and split unchanged');
   await val("T.tab('Preview').focus();true");await key('ArrowRight',39);
   await ok("document.activeElement===T.tab('Editor')&&T.tab('Editor').getAttribute('aria-selected')==='true'",'locked keyboard selection and focus still work');
   await click("T.tab('Preview')");
   await ok("T.tab('Preview').getAttribute('aria-selected')==='true'",'locked pointer selects tab');
   await val("T.q('input').select();true");await send('Input.insertText',{text:'Still editable'});await wait(50);
   await click("T.lock()");
   await ok("!T.side().querySelector('header').hidden&&T.q('input').value==='Still editable'&&T.names()==='Preview,Editor'&&T.range()==='66'","unlock restores chrome, not layout or panel contents");

   await ok("T.all('.di-float-action').length===0","demo has no Float buttons");
   const open="(()=>{const r=T.q('[data-dock-stack=editor]').getBoundingClientRect();return [Math.round(r.left+r.width*.40),Math.round(r.top+r.height*.51)]})()";
   const workspaceOutside="(()=>{const r=T.q('[data-dear-workspace]').getBoundingClientRect();return [Math.round(r.left+r.width*.50),Math.round(r.bottom+12)]})()";
   await drag("T.tab('Preview')",workspaceOutside);
   await ok("!T.q('.di-floating-panel')&&T.names()==='Preview,Editor'",'release outside workspace cancels');
   await drag("T.tab('Preview')",open);
   await ok("T.q('.di-floating-panel strong').textContent==='Preview'&&!T.tab('Preview')",'plain trusted pointer release into center detaches tab');
   const origin=await val("T.q('.di-floating-panel').style.left");
   const move="(()=>{const r=T.q('[data-dock-stack=editor]').getBoundingClientRect();return [Math.round(r.left+r.width*.55),Math.round(r.top+r.height*.63)]})()";
   await drag("T.q('.di-floating-header')",move);
   await ok("T.q('.di-floating-panel').style.left!=="+JSON.stringify(origin),'trusted pointer moves detached window within workspace');
   await click("T.lock()");
   const position=await val("T.q('.di-floating-panel').style.left");
   await val("T.q('.di-floating-header').focus();true");await key('ArrowRight',39);
   await ok("T.q('.di-floating-panel').style.left==="+JSON.stringify(position)+"&&T.f('Dock Preview')===null",'locked floating panel cannot move or dock');
   await click("T.lock()");
   const dock="(()=>{const r=T.tab('Editor').getBoundingClientRect();return [Math.round(r.left+r.width*.5),Math.round(r.top+r.height*.5)]})()";
   await drag("T.q('.di-floating-header')",dock);
   await ok("!T.q('.di-floating-panel')&&T.names().split(',').includes('Preview')",'trusted title drag docks into target tab strip');
   await drag("T.side().querySelector('.di-grip')",open);
   await ok("T.q('.di-floating-panel strong').textContent==='Notes'&&T.q('input').value==='Still editable'",'singleton header grip tears off and app-owned note survives');
   await click("T.f('Dock Notes')");
   await ok("!T.q('.di-floating-panel')&&!!T.tab('Notes')",'Dock button remains as return alternative');
   await val("T.tab('Preview').focus();true");
   await send('Input.dispatchKeyEvent',{type:'keyDown',key:'F',code:'KeyF',windowsVirtualKeyCode:70,modifiers:9});
   await send('Input.dispatchKeyEvent',{type:'keyUp',key:'F',code:'KeyF',windowsVirtualKeyCode:70,modifiers:9});await wait(100);
   await ok("T.q('.di-floating-panel strong').textContent==='Preview'",'Alt+Shift+F remains a keyboard alternative');
   await click("T.f('Dock Preview')");
   await click("T.f('Close Preview')");
   await ok("!T.q('.di-floating-panel')&&!T.tab('Preview')",'normal close continues working');
   console.log(width+' PASS '+n);
  }
  if(errors.length)throw Error(errors.join('\n'));
 }finally{if(send)await Promise.race([send('Browser.close').catch(()=>{}),wait(100)]);if(ws)ws.close();proc.kill();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
