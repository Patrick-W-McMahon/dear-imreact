'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{spawn}=require('node:child_process'),{pathToFileURL}=require('node:url');
const file=path.resolve(__dirname,'../demo-dist/index.html'),chrome=process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe';
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function until(f){for(let i=0;i<140;i++){try{const x=await f();if(x)return x;}catch{}await wait(45);}throw Error('Demo timeout');}
async function run(){
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'dear-file-picker-'));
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
  for(const width of [1280,510]){
    await send('Emulation.setDeviceMetricsOverride',{width,height:850,deviceScaleFactor:1,mobile:false});
    await send('Page.navigate',{url:pathToFileURL(file).href+'?picker='+width+'#window-dialogs'});
    await until(()=>val("Array.from(document.querySelectorAll('button')).some(b=>b.textContent.trim()==='Open a file')"));
    await val(`window.P={
      trigger:t=>[...document.querySelectorAll('button')].find(b=>b.textContent.trim()===t&&!b.closest('dialog')),
      d:()=>document.querySelector('dialog[open]:has(.di-file-picker)'),
      b:t=>[...P.d().querySelectorAll('button')].find(b=>b.textContent.trim()===t),
      click:b=>{b.focus();b.click()},
      report:t=>[...document.querySelectorAll('[role=status]')].some(e=>e.textContent===t)
    }; true`);
    const check=(label,expr)=>until(()=>val("Boolean("+expr+")")).catch(async()=>{throw Error(width+' '+label+' '+JSON.stringify(await val("P.d() ? {buttons:Array.from(P.d().querySelectorAll('button')).map(b=>b.textContent),type:P.d().querySelector('select')?.value} : {}")));});
    await val("P.click(P.trigger('Open a file'))");
    await check('open focus and disabled entries',"P.d()&&document.activeElement.textContent==='Projects'&&P.b('Open').disabled&&P.b('Locked.csv').disabled");
    await check('dialog fits viewport','P.d().getBoundingClientRect().width<=innerWidth');
    await nativelySet('dialog[open] select','csv');
    await check('file filter', "P.b('Budget.csv')&&!P.b('Cover.png')&&[...P.d().querySelectorAll('button')].find(b=>b.textContent.includes('Archive'))");
    await val("P.click([...P.d().querySelectorAll('button')].find(b=>b.textContent.includes('Archive')))");
    await check('open folder', "P.b('Projects')&&P.b('Prior budget.csv')&&P.b('Open').disabled");
    await val("P.click(P.b('Projects'))");
    await check('return via breadcrumb', "P.b('Budget.csv')&&P.b('Open').disabled");
    await key('Escape',27);
    await check('escape and restore focus',"!P.d()&&document.activeElement===P.trigger('Open a file')");
    await key('Enter',13,'\r');
    await check('keyboard reopen',"P.d()");
    await val("P.b('Budget.csv').focus()");
    await key('Enter',13,'\r');
    await check('keyboard selection',"P.b('Budget.csv').getAttribute('aria-pressed')==='true'&&!P.b('Open').disabled");
    await val("P.b('Open').focus()");
    await key('Enter',13,'\r');
    await check('open callback',"!P.d()&&P.report('Selected Budget.csv')");
    await val("P.click(P.trigger('Save As'))");
    await check('save initial name', "P.d()?.querySelector('input').value==='Report.csv'");
    await nativelySet('dialog[open] input','wrong.png');
    await val("P.click(P.b('Save'))");
    await check('host validation', "P.d()?.querySelector('[role=alert]')?.textContent.includes('Use a .csv filename')");
    await nativelySet('dialog[open] input','New.csv');
    await val("P.d().querySelector('input').focus()");
    await key('Enter',13,'\r');
    await check('save callback and focus', "!P.d()&&P.report('Requested save as New.csv')&&document.activeElement===P.trigger('Save As')");
    console.log(width+' PASS: filter, disabled entry, folder and breadcrumbs, keyboard open, Escape/focus restore, Save As validation and callbacks');
  }
  if(errors.length)throw Error(errors.join('\n'));
 }finally{if(send)await Promise.race([send('Browser.close').catch(()=>{}),wait(100)]);if(ws)ws.close();proc.kill();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
