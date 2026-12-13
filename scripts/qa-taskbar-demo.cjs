'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{spawn}=require('node:child_process'),{pathToFileURL}=require('node:url');
const file=path.resolve(__dirname,'../demo-dist/index.html'),chrome=process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe';
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function until(f){for(let i=0;i<140;i++){try{const x=await f();if(x)return x;}catch{}await wait(45);}throw Error('Demo timeout');}
async function run(){
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'dear-taskbar-'));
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
   await send('Page.navigate',{url:pathToFileURL(file).href+'?w='+width+'#window-chrome'});
   await until(()=>val("!!document.querySelector('.demo-taskbar-workspace')"));
   await val(`window.T={
    app:id=>document.querySelector('.demo-taskbar-workspace [data-app="'+id+'"]'),
    btn:id=>document.querySelector('[data-di-taskbar-app="'+id+'"]'),
    click:(id,act)=>T.app(id).querySelector('[data-dear-window-action="'+act+'"]').click(),
    stage:document.querySelector('.demo-taskbar-stage'),
    bar:document.querySelector('.demo-taskbar-workspace .di-taskbar')
   };true`);
   const mouse=async(type,x,y,button='none',buttons=0)=>send('Input.dispatchMouseEvent',{type,x,y,button,buttons,...(button==='left'?{clickCount:1}:{})});
   const drag=async(dx,dy)=>{
    const [x,y]=await val("(()=>{const r=T.app('notes').querySelector('header').getBoundingClientRect();return [Math.round(r.left+27),Math.round(r.top+r.height/2)]})()");
    await mouse('mouseMoved',x,y);
    await mouse('mousePressed',x,y,'left',1);
    await mouse('mouseMoved',x+dx,y+dy,'none',1);
    await wait(60);
    await mouse('mouseReleased',x+dx,y+dy,'left');
    await wait(60);
   };
   let checks=0;const ok=async (e,label)=>{if(!await val(e))throw Error(width+': '+label);checks++;};
   await ok("T.bar.getAttribute('aria-label')==='Demo workspace apps'&&T.bar.querySelectorAll('button').length===2",'two scoped icons');
   await ok("T.app('notes').hidden&&T.app('counter').hidden&&T.btn('notes').getAttribute('aria-controls')===T.app('notes').id",'windows launch only by request');
   await val("T.btn('notes').focus()");await key('ArrowRight',39);
   await ok("document.activeElement===T.btn('counter')",'arrow navigation');
   await key('Home',36);await ok("document.activeElement===T.btn('notes')",'Home selects first app control');
   await key('Enter',13,'\r');await wait(100);
   await ok("!T.app('notes').hidden&&T.btn('notes').getAttribute('aria-current')==='true'&&document.activeElement===T.app('notes').querySelector('header')",'Enter launches and focuses only local window');
   await ok("(()=>{const n=T.app('notes'),a=getComputedStyle(n),b=getComputedStyle(n.querySelector('header'));return a.borderTopWidth==='1px'&&a.borderTopColor!==a.backgroundColor&&b.backgroundColor!==a.backgroundColor&&b.cursor==='grab'})()",'distinct frame, tinted title and grab affordance');
   await val("T.stage.scrollIntoView({block:'center'});true");await wait(110);
   await val("window.start=[T.app('notes').offsetLeft,T.app('notes').offsetTop]");
   await drag(34,27);
   await ok("(()=>{const n=T.app('notes');return n.offsetLeft>start[0]+15&&n.offsetTop>start[1]+12&&!n.classList.contains('di-window-moving')&&document.activeElement===n.querySelector('header')})()",'trusted title drag moves both axes, focuses and releases capture');
   await val("window.beforeKeys=[T.app('notes').offsetLeft,T.app('notes').offsetTop]");
   await key('ArrowLeft',37);await key('ArrowUp',38);
   await ok("T.app('notes').offsetLeft===beforeKeys[0]-8&&T.app('notes').offsetTop===beforeKeys[1]-8",'title keyboard arrows move by one step');
   const [dx,dy]=await val("(()=>{const h=T.app('notes').querySelector('header').getBoundingClientRect(),s=T.stage.getBoundingClientRect();return [Math.round(s.left-h.left-29),Math.round(s.top-h.top-h.height/2-2)]})()");
   await drag(dx,dy);
   await ok("T.app('notes').offsetLeft===0&&T.app('notes').offsetTop===0",'pointer capture clamps drag beyond stage edges');
   await drag(32,23);
   await val("window.restored=[T.app('notes').offsetLeft,T.app('notes').offsetTop]");
   await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
   await ok("getComputedStyle(T.app('notes')).transitionDuration==='0s'&&T.app('notes').getBoundingClientRect().right<=T.stage.getBoundingClientRect().right+1",'reduced-motion window remains bounded without transitions');
   await val("const ta=T.app('notes').querySelector('textarea');ta.focus();ta.select();true");
   await send('Input.insertText',{text:'Fixture note survives'});await wait(60);
   await val("T.click('notes','maximize')");await wait(80);
   await ok("T.app('notes').classList.contains('di-window-maximized')&&T.app('notes').getBoundingClientRect().bottom<=T.bar.getBoundingClientRect().top+1",'maximizes inside workspace above bottom bar');
   await val("T.click('notes','minimize')");await wait(80);
   await ok("T.app('notes').hidden&&document.activeElement===T.btn('notes')&&T.btn('notes').getAttribute('aria-label')==='Restore Notes'",'minimize focuses matching launcher');
   await key('Enter',13,'\r');await wait(80);
   await ok("T.app('notes').classList.contains('di-window-maximized')&&T.app('notes').querySelector('textarea').value==='Fixture note survives'",'restore preserves maximized layout and note');
   await val("T.click('notes','maximize')");await wait(80);
   await ok("!T.app('notes').classList.contains('di-window-maximized')&&T.app('notes').offsetLeft===restored[0]&&T.app('notes').offsetTop===restored[1]",'restore size and minimize round trip preserve dragged position');
   await val("document.querySelector('[data-preview-theme]').setAttribute('data-preview-theme','dark')");
   await ok("(()=>{const n=T.app('notes'),a=getComputedStyle(n),b=getComputedStyle(n.querySelector('header'));return a.borderTopColor!==a.backgroundColor&&b.backgroundColor!==a.backgroundColor})()",'frame and title remain distinct with dark theme');
   await val("T.btn('counter').click()");await wait(80);
   await ok("!T.app('counter').hidden&&!T.app('notes').hidden&&T.btn('counter').getAttribute('aria-current')==='true'",'independent app windows and active indicator');
   await val("T.app('counter').querySelector('.demo-taskbar-app-content button').click()");await wait(80);
   await val("T.click('counter','minimize')");await wait(80);
   await val("T.btn('counter').click()");await wait(100);
   await ok("T.app('counter').querySelector('output').textContent==='1'",'counter survives minimize/restore');
   await val("T.click('notes','close')");await wait(80);
   await ok("T.app('notes').hidden&&document.activeElement===T.btn('notes')&&!T.app('counter').hidden&&T.app('counter').querySelector('output').textContent==='1'",'close focuses its icon without affecting other app');
   await val("T.btn('notes').click()");await wait(80);
   await ok("T.app('notes').querySelector('textarea').value==='Fixture note survives'",'app-owned state survives relaunch');
   await val("T.bar.style.setProperty('--di-taskbar-background','#225544');T.bar.style.setProperty('--di-taskbar-icon-size','22px')");
   await ok("getComputedStyle(T.bar).backgroundColor==='rgb(34, 85, 68)'&&getComputedStyle(T.bar.querySelector('svg')).width==='22px'",'public theme tokens override in consumer only');
   await ok("T.bar.getBoundingClientRect().bottom<=document.querySelector('.demo-taskbar-workspace').getBoundingClientRect().bottom&&T.bar.getBoundingClientRect().width<=innerWidth+1",'bar is nested and bounded, not global');
   console.log(width+' PASS '+checks);
  }
  if(errors.length)throw Error(errors.join('\n'));
 }finally{if(send)await Promise.race([send('Browser.close').catch(()=>{}),wait(100)]);if(ws)ws.close();proc.kill();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
