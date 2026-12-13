'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{spawn}=require('node:child_process'),{pathToFileURL}=require('node:url');
const file=path.resolve(__dirname,'../demo-dist/index.html'),chrome=process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe';
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function until(f){for(let i=0;i<140;i++){try{const x=await f();if(x)return x;}catch{}await wait(45);}throw Error('Demo timeout');}
async function run(){
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'dear-chart-data-'));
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
   await send('Page.navigate',{url:pathToFileURL(file).href+'?w='+width+'#basic-charts'});
   await until(()=>val("document.querySelectorAll('.di-chart-sheet').length===10"));
   await val(`window.T={
    v:name=>document.querySelector('[aria-label="'+name+' live preview"]'),
    grid:name=>T.v(name).querySelector('[role=grid]'),
    host:name=>T.grid(name).parentElement,
    active:name=>document.getElementById(T.grid(name).getAttribute('aria-activedescendant')),
    row:(name,i)=>[...T.grid(name).querySelectorAll('tr[aria-rowindex="'+(i+2)+'"] td')].map(c=>c.textContent),
    headers:name=>[...T.grid(name).querySelectorAll('thead th')].map(c=>c.textContent),
   };true`);
   let n=0;
   const ok=async(e,l)=>{if(!await val(e))throw Error(width+': '+l);n++;};
   const open=async name=>{
    const q=JSON.stringify(name);
    await val("T.v("+q+").querySelector('summary').focus();true");await key('Enter',13,'\r');
   };
   const series='Vertical bar chart',pie='Pie chart',bubble='Bubble chart',candle='Candlestick chart';
   await ok("[...document.querySelectorAll('.di-chart-sheet')].every(p=>p.classList.contains('di-spreadsheet-viewport')&&p.firstElementChild.matches('table.di-spreadsheet[aria-readonly=true]'))",'all ten previews are real SpreadsheetViewport grids');
   await ok("!T.v('Package size and contents').querySelector('.di-chart-sheet')&&!T.v('Repository languages').querySelector('.di-chart-sheet')",'Breakdown bar legends unchanged');
   await open(series);
   await ok("T.grid('Vertical bar chart').getAttribute('aria-label')==='Weekly net change data'&&T.headers('Vertical bar chart').join(',')==='Week,Net change'&&T.v('Vertical bar chart').querySelector('.di-chart-data-caption').textContent==='Items by week'",'disclosure preserves category, series and caption');
   await ok("T.row('Vertical bar chart',0).join(',')==='Week 1,12'&&T.row('Vertical bar chart',2).join(',')==='Week 3,-3'&&T.row('Vertical bar chart',4).join(',')==='Week 5,No data'",'numeric, signed and missing values preserved');
   await key('Tab',9);await ok("document.activeElement===T.grid('Vertical bar chart')&&T.active('Vertical bar chart').textContent==='Week 1'",'Tab enters directly into labeled grid and active category');
   await key('ArrowRight',39);await key('ArrowDown',40);
   await ok("T.active('Vertical bar chart').textContent==='19'&&T.active('Vertical bar chart').classList.contains('cur')",'keyboard goes to exact value');
   await key('End',35);await key('Home',36);await ok("T.active('Vertical bar chart').textContent==='Week 2'",'Home returns to row heading');
   await open(pie);
   await ok("T.headers('Pie chart').join(',')==='Category,Value (visits),Share'&&T.row('Pie chart',0).join(',')==='Direct,380 visits,32.1%'",'unit and formatted share preserved');
   await open(bubble);
   await ok("T.row('Bubble chart',0).join(',')==='Harbor,14,86,90,Delivery,Shown'&&T.headers('Bubble chart').join(',')==='Point,Hours,Quality score,Responses,Category,Plot'",'mixed numeric and descriptive bubble columns preserved');
   await open(candle);
   await ok("T.row('Candlestick chart',3).join(',')==='Thu 07,—,—,—,—,No data'&&T.row('Candlestick chart',6).at(-1)==='Invalid OHLC, not plotted'",'OHLC gap and invalid status retained');
   await ok("T.host('Candlestick chart').clientHeight<=240&&T.host('Candlestick chart').getBoundingClientRect().right<=innerWidth",'compact viewport stays within chart bounds');
   if(width===510){
    await ok("T.host('Candlestick chart').scrollWidth>T.host('Candlestick chart').clientWidth",'narrow columns scroll internally');
    await val("T.grid('Candlestick chart').focus();true");await key('End',35);
    await ok("T.host('Candlestick chart').scrollLeft>0&&T.active('Candlestick chart').getAttribute('data-c')==='4'",'keyboard scroll reaches last column');
   }
   await val("window.baseSheetBg=getComputedStyle(T.host('Candlestick chart')).backgroundColor;T.v('Candlestick chart').querySelector('[aria-label=\"Candlestick chart preview theme\"] button:last-child').click();true");await wait(100);
   await ok("getComputedStyle(T.host('Candlestick chart')).backgroundColor!==window.baseSheetBg&&getComputedStyle(T.host('Candlestick chart')).backgroundColor===getComputedStyle(T.v('Candlestick chart').querySelector('.di-basic-chart-plot')).backgroundColor",'viewport inherits matching Light/Dark chart colors');
   console.log(width+' PASS '+n);
  }
  if(errors.length)throw Error(errors.join('\n'));
 }finally{if(send)await Promise.race([send('Browser.close').catch(()=>{}),wait(100)]);if(ws)ws.close();proc.kill();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
