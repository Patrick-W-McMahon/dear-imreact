'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{spawn}=require('node:child_process'),{pathToFileURL}=require('node:url');
const file=path.resolve(__dirname,'../demo-dist/index.html'),chrome=process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe';
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function until(f){for(let i=0;i<140;i++){try{const x=await f();if(x)return x;}catch{}await wait(45);}throw Error('Demo timeout');}
async function run(){
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'dear-searchable-palette-'));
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
    await send('Page.navigate',{url:pathToFileURL(file).href+'?palette='+width+'#searchable-palette'});
    await until(()=>val("Array.from(document.querySelectorAll('button')).some(b=>b.textContent.trim()==='Open command palette')"));
    await val(`window.P={
      opener:()=>[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Open command palette'),
      dialog:()=>document.querySelector('dialog[open]:has(.di-searchable-palette)'),
      search:(label)=>document.querySelector('input[aria-label="'+label+'"]'),
      option:(term)=>[...document.querySelectorAll('.di-searchable-palette [role=option]')].find(x=>x.textContent.includes(term)),
      active:()=>document.getElementById(document.activeElement.getAttribute('aria-activedescendant')),
      report:t=>[...document.querySelectorAll('[role=status]')].some(e=>e.textContent===t)
    }; true`);
    const check=(label,expr)=>until(()=>val("Boolean("+expr+")")).catch(()=>{throw Error(width+' '+label);});
    await val("P.opener().focus()");
    await key('Enter',13,'\r');
    await check('modal focus and fit', "P.dialog()&&document.activeElement===P.search('Search commands')&&P.dialog().getBoundingClientRect().width<=innerWidth");
    await key('ArrowUp',38);
    await check('keyboard wraps past disabled', "P.active()?.textContent==='Format Draft'");
    await nativelySet('input[aria-label="Search commands"]','publish');
    await check('disabled only', "P.option('Publish Draft')?.getAttribute('aria-disabled')==='true'&&!P.active()&&P.report('1 result')");
    await val("P.option('Publish Draft').click()");
    await key('Enter',13,'\r');
    await check('disabled cannot activate', "P.dialog()&&!P.report('Host received command: Publish Draft')");
    await nativelySet('input[aria-label="Search commands"]','unknown query');
    await check('empty result', "P.report('No matching items')&&!P.active()");
    await key('Escape',27);
    await check('escape restores opener', "!P.dialog()&&document.activeElement===P.opener()");
    await key('Enter',13,'\r');
    await check('reopen', "P.dialog()&&document.activeElement===P.search('Search commands')");
    await nativelySet('input[aria-label="Search commands"]','navigation jump');
    await check('keyword and group matching', "P.active()?.textContent==='Go to Outline'&&P.report('1 result')&&!P.option('Open Recent')");
    await key('Enter',13,'\r');
    await check('host command callback and focus', "!P.dialog()&&P.report('Host received command: Go to Outline')&&document.activeElement===P.opener()");
    await val("P.search('Search widgets').focus()");
    await nativelySet('input[aria-label="Search widgets"]','trend');
    await check('second host filters', "P.active()?.textContent.includes('Line Chart')&&!P.option('Text Card')");
    await key('Escape',27);
    await check('inline escape clears and retains focus', "P.search('Search widgets').value===''&&document.activeElement===P.search('Search widgets')&&P.report('4 results')");
    await val("P.option('Text Card').click()");
    await check('host widget callback', "P.report('Host received widget: Text Card')");
    console.log(width+' PASS: modal keyboard/focus, disabled and empty results, group/keyword, inline and modal Escape, two host callbacks');
  }
  if(errors.length)throw Error(errors.join('\n'));
 }finally{if(send)await Promise.race([send('Browser.close').catch(()=>{}),wait(100)]);if(ws)ws.close();proc.kill();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
