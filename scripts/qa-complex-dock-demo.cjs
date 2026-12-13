'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{spawn}=require('node:child_process'),{pathToFileURL}=require('node:url');
const file=path.resolve(__dirname,'../demo-dist/index.html'),chrome=process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe';
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function until(f){for(let i=0;i<140;i++){try{const x=await f();if(x)return x;}catch{}await wait(45);}throw Error('Demo timeout');}
async function run(){
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'dear-complex-dock-'));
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
   await send('Emulation.setDeviceMetricsOverride',{width,height:950,deviceScaleFactor:1,mobile:false});
   await send('Page.navigate',{url:pathToFileURL(file).href+'?w='+width+'#docking'});
   const expected=width===1280?'wide':'compact';
   await until(()=>val(`document.querySelector('.demo-complex-dock [data-arrangement]')?.dataset.arrangement==='${expected}'`));
   await val(`window.T={root:document.querySelector('.demo-complex-dock'),
     q:s=>T.root.querySelector(s),all:s=>[...T.root.querySelectorAll(s)],
     tab:name=>T.all('[role=tab]').find(b=>b.textContent.trim()===name),
     f:label=>T.q('[aria-label="'+label+'"]'),
     box:id=>T.q('[data-dock-stack="'+id+'"]').getBoundingClientRect(),
     mode:()=>T.q('[data-arrangement]').dataset.arrangement,
     setMode:mode=>{T.q('select').value=mode;T.q('select').dispatchEvent(new Event('change',{bubbles:true}));}
   };T.root.scrollIntoView({block:'center'});true`);
   let n=0;const ok=async(e,label)=>{if(!await val(e))throw Error(width+': '+label);n++;};
   const click=async(e)=>{await val(e+'.click();true');await wait(65);};
   await ok("T.all('[data-dock-stack]').length===4&&T.all('[role=tab]').length===8",'four independently tabbed stacks');
   await ok(width===1280
     ? "T.box('library').right<T.box('stage').left&&T.box('stage').right<T.box('inspector').left&&T.box('stage').bottom<T.box('bottom').top"
     : "T.box('stage').bottom<T.box('library').top&&T.box('library').right<T.box('inspector').left&&T.box('library').bottom<T.box('bottom').top",'correct wide or compact geometry');
   await ok("T.q('[data-dear-workspace]').getBoundingClientRect().right<=innerWidth&&T.box('stage').width>130",'viewport fit and usable canvas');
   await ok("!T.f('Close Assets')&&!T.f('Close Canvas')&&!T.f('Close Inspect')&&!T.f('Close Events')&&!!T.f('Close Preview')",'anchors protected while auxiliary tabs closable');
   await click("T.all('button').find(b=>b.textContent==='Diamond')");
   await ok("!!T.f('Diamond artwork')&&T.q('[aria-label=\"Workspace events\"] li').textContent==='Selected diamond'",'palette updates shared canvas and event log');
   await val("T.tab('Canvas').focus();true");await key('ArrowRight',39);
   await ok("document.activeElement===T.tab('Preview')&&T.tab('Preview').getAttribute('aria-selected')==='true'&&!!T.f('Diamond artwork')",'keyboard preview selection shares artwork');
   await val("T.q('input[type=range]').focus();true");await key('ArrowRight',39);
   await ok("T.q('output').textContent==='49 px'&&T.f('Diamond artwork').firstElementChild.style.inlineSize==='49px'",'inspector updates active preview');
   await click("T.tab('Style')");
   await val("const select=T.q('[data-dock-stack=inspector] select');select.value='#70d6b0';select.dispatchEvent(new Event('change',{bubbles:true}));true");await wait(65);
   await ok("T.f('Diamond artwork').firstElementChild.style.background==='rgb(112, 214, 176)'",'style tab updates fill');
   await click("T.tab('Layers')");
   await click("T.q('input[type=checkbox]')");
   await ok("!!T.f('Artwork hidden')",'layer control toggles canvas visibility');
   await click("T.q('input[type=checkbox]')");
   await click("T.tab('Notes')");
   await val("T.q('[data-dock-stack=bottom] input').focus();true");await send('Input.insertText',{text:'Review frame'});await wait(65);
   await click("T.f('Close Preview')");
   await ok("!T.tab('Preview')&&T.tab('Canvas').getAttribute('aria-selected')==='true'","close falls back to protected canvas");
   await val("T.setMode("+JSON.stringify(width===1280?'compact':'wide')+");true");await wait(85);
   await ok("T.mode()!=="+JSON.stringify(expected)+"&&!!T.tab('Preview')&&!!T.f('Diamond artwork')","other arrangement keeps its own layout and shared project state");
   await val("T.setMode('auto');true");await wait(85);
   await ok("T.mode()==="+JSON.stringify(expected)+"&&!T.tab('Preview')&&T.q('[data-dock-stack=bottom] input').value==='Review frame'",'return preserves arrangement and project note');
   const before=await val("Number(T.q('[data-dear-workspace] > .di-split > [role=separator]').getAttribute('aria-valuenow'))");
   await val("T.q('[data-dear-workspace] > .di-split > [role=separator]').focus();true");await key('ArrowDown',40);
   await ok("Number(T.q('[data-dear-workspace] > .di-split > [role=separator]').getAttribute('aria-valuenow'))==="+(before+4),'nested split keyboard sizing');
   await click("T.all('button').find(b=>b.textContent==='Reset arrangement')");
   await ok("!!T.tab('Preview')&&Number(T.q('[data-dear-workspace] > .di-split > [role=separator]').getAttribute('aria-valuenow'))==="+before+"&&!!T.f('Diamond artwork')",'reset restores layout not project content');
   console.log(width+' PASS '+n);
  }
  if(errors.length)throw Error(errors.join('\n'));
 }finally{if(send)await Promise.race([send('Browser.close').catch(()=>{}),wait(100)]);if(ws)ws.close();proc.kill();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
