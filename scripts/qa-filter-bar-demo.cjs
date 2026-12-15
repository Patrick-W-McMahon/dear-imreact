'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{spawn}=require('node:child_process'),{pathToFileURL}=require('node:url');
const file=path.resolve(__dirname,'../demo-dist/index.html'),chrome=process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe';
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function until(f){for(let i=0;i<140;i++){try{const x=await f();if(x)return x;}catch{}await wait(45);}throw Error('Demo timeout');}
async function run(){
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'deer-filter-bar-'));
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

  const nativelySet=(selector,value)=>val(`(() => {
    let field=document.querySelector(${JSON.stringify(selector)});
    let prototype=Object.getPrototypeOf(field);
    Object.getOwnPropertyDescriptor(prototype,'value').set.call(field,${JSON.stringify(value)});
    field.dispatchEvent(new Event(field.tagName==='SELECT'?'change':'input',{bubbles:true}));
  })()`);
  for(const width of [1280,510,360]){
    await send('Emulation.setDeviceMetricsOverride',{width,height:850,deviceScaleFactor:1,mobile:false});
    await send('Page.navigate',{url:pathToFileURL(file).href+'?filter='+width+'#filter-bar'});
    await until(()=>val("Boolean(document.querySelector('.di-filter-bar'))"));
    await val(`window.F={
      root:()=>document.querySelector('.di-filter-bar'),
      selects:()=>F.root().querySelectorAll('select'),
      project:()=>F.root().querySelector('[role=combobox]'),
      clear:()=>F.root().querySelector('.di-filter-bar-fields > button'),
      count:t=>F.root().querySelector('[role=status]').textContent===t,
      rows:()=>[...document.querySelectorAll('[aria-label="Matching assignments"] tbody tr')].map(r=>r.cells[0].textContent),
      choices:()=>[...F.root().querySelectorAll('[role=option]')].map(o=>o.textContent.trim())
    }; true`);
    const check=(label,expr)=>until(()=>val("Boolean("+expr+")")).catch(()=>{throw Error(width+' '+label);});
    await check('initial count, labels and clear', "F.count('Showing 5 of 5 assignments') && F.clear().disabled && F.project().labels[0].textContent==='Project' && F.rows().length===5");
    await check('compact layout fits', 'F.root().scrollWidth<=F.root().clientWidth+1');
    await val("F.selects()[0].focus()");
    await key('Tab',9);
    await check('keyboard moves to project', 'document.activeElement===F.project()');
    await nativelySet('.di-filter-bar select','option:Production');
    await check('workspace updates rows and count', "F.count('Showing 3 of 5 assignments') && !F.rows().includes('Shape studies')");
    await key('ArrowDown',40);
    await check('project options are dependent', "F.choices().join('|')==='All projects|Film|Photography'");
    await key('ArrowDown',40);
    await key('Enter',13,'\r');
    await check('keyboard commits project and keeps focus', "F.project().value==='Film' && F.count('Showing 2 of 5 assignments') && document.activeElement===F.project()");
    await nativelySet('.di-filter-bar-field:nth-child(3) select','option:Ready');
    await check('zero match announces', "F.count('Showing 0 of 5 assignments') && F.rows().length===0 && document.body.textContent.includes('No assignments match these filters.')");
    await val("F.clear().focus()");
    await key('Enter',13,'\r');
    await check('keyboard clear', "F.clear().disabled && F.project().value==='All projects' && F.selects()[0].value==='all' && F.selects()[1].value==='all' && F.count('Showing 5 of 5 assignments')");
    console.log(width+' PASS: labels, keyboard, dependent choice, zero/live count, clear and responsive layout');
  }
  if(errors.length)throw Error(errors.join('\n'));
 }finally{if(send)await Promise.race([send('Browser.close').catch(()=>{}),wait(100)]);if(ws)ws.close();proc.kill();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
