'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{spawn}=require('node:child_process'),{pathToFileURL}=require('node:url');
const file=path.resolve(__dirname,'../demo-dist/index.html'),chrome=process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe';
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function until(f){for(let i=0;i<140;i++){try{const x=await f();if(x)return x;}catch{}await wait(45);}throw Error('Demo timeout');}
async function run(){
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'dear-classic-tree-'));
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
   await send('Page.navigate',{url:pathToFileURL(file).href+'?w='+width+'#tree-view'});
   await until(()=>val("!!document.querySelector('.demo-classic-tree')"));
   await val(`window.T={root:document.querySelector('.demo-classic-tree'),
     tree:name=>T.root.querySelector('[aria-label="'+name+' classic folders"]'),
     row:(label,name="Dark")=>[...T.tree(name).querySelectorAll('[role=treeitem]')].find(b=>b.getAttribute("aria-label")===label),
     cells:row=>[...row.querySelectorAll('.di-tree-guide-cell')],
     status:()=>T.root.querySelector('[role=status]').textContent
   };T.root.scrollIntoView({block:'center'});true`);
   let n=0;const ok=async(e,l)=>{if(!await val(e))throw Error(width+': '+l);n++;};
   await ok("T.tree('Dark').dataset.guides==='branches'&&T.tree('Light').dataset.guides==='branches'&&document.querySelector('[aria-label=\"Example library\"]').dataset.guides==='on'",'classic opt-in and legacy guides unaffected');
   await ok("getComputedStyle(T.tree('Dark')).backgroundColor!==getComputedStyle(T.tree('Light')).backgroundColor",'visible dark and light palettes');
   await ok("T.tree('Light').getBoundingClientRect().right<=innerWidth&&T.tree('Dark').getBoundingClientRect().right<=innerWidth",'no page overflow');
   await ok(width===1280?"T.tree('Dark').getBoundingClientRect().top===T.tree('Light').getBoundingClientRect().top":"T.tree('Dark').getBoundingClientRect().bottom<T.tree('Light').getBoundingClientRect().top",'responsive side-by-side or stacked geometry');
   await ok("T.cells(T.row('My Computer')).length===0&&T.cells(T.row('Storyboard sketches and reference notes.txt')).length===5",'varied depth with no false root elbow');
   await ok("T.cells(T.row('Palette.png')).map(e=>e.dataset.line||'-').join(',')==='through,through,through,through,stop'&&T.cells(T.row('Removable Media')).at(-1).dataset.line==='stop'",'ancestor stem continues and last sibling stops');
   await ok("getComputedStyle(T.cells(T.row('Palette.png')).at(-1),'::before').bottom==='14px'&&getComputedStyle(T.cells(T.row('Palette.png')).at(-1),'::after').borderTopWidth==='1px'&&getComputedStyle(T.row('My Computer'),'::after').borderLeftWidth==='1px'",'painted stop, elbow and parent stem');
   await ok("getComputedStyle(T.cells(T.row('Readme.txt')).at(-1),'::after').right==='-28px'&&T.row('System').getAttribute('aria-expanded')==='false'&&!T.row('Fonts')",'leaf branch reaches icon and collapsed contents stay hidden');
   await val("T.row('System').focus();true");await key('ArrowRight',39);
   await ok("T.row('System').getAttribute('aria-expanded')==='true'&&T.cells(T.row('Fonts')).map(e=>e.dataset.line||'-').join(',')==='through,-,stop'",'keyboard expansion marks only real ancestor continuation');
   await key('ArrowRight',39);
   await ok("document.activeElement===T.row('Fonts')&&T.row('Fonts').getAttribute('aria-level')==='4'&&T.row('Fonts').getAttribute('aria-posinset')==='1'",'roving focus and treeitem ARIA unchanged');
   await key('Enter',13,'\r');
   await ok("T.row('Fonts').getAttribute('aria-selected')==='true'&&T.status()==='Selected: Fonts'&&T.row('Readme.txt','Light').getAttribute('aria-selected')==='true'",'keyboard selection and independent themes');
   await key('ArrowLeft',37);await key('ArrowLeft',37);
   await ok("document.activeElement===T.row('System')&&!T.row('Fonts')",'keyboard collapse removes descendant guides and rows');
   await val("T.row('Archive','Light').querySelector('.di-tree-toggle').click();true");await wait(55);
   await ok("!!T.row('Old versions','Light')&&!T.row('Old versions')&&T.row('Old versions','Light').querySelector('.di-tree-indent').getAttribute('aria-hidden')==='true'",'click expansion remains independent and decoration hidden from AT');
   await val("T.tree('Dark').dir='rtl';true");
   await ok("getComputedStyle(T.cells(T.row('Palette.png')).at(-1),'::after').borderTopWidth==='1px'&&getComputedStyle(T.cells(T.row('Palette.png')).at(-1),'::before').borderRightWidth==='1px'",'logical controls flip guide geometry in RTL');
   console.log(width+' PASS '+n);
  }
  if(errors.length)throw Error(errors.join('\n'));
 }finally{if(send)await Promise.race([send('Browser.close').catch(()=>{}),wait(100)]);if(ws)ws.close();proc.kill();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
