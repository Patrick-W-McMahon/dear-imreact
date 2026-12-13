import React,{useId,useLayoutEffect,useRef,useState} from "react";
import {createPortal} from "react-dom";
import {createWindowChrome,WorkspaceTaskbar} from "dear-imreact";

const apps=[
 {id:"notes",label:"Notes",glyph:<svg viewBox="0 0 24 24"><path d="M6 4h12v16H6zM9 8h6M9 12h6M9 16h4"/></svg>},
 {id:"counter",label:"Counter",glyph:<svg viewBox="0 0 24 24"><path d="M5 4h14v16H5zM8 8h8M9 13h2m-1-1v2m3 2h3"/></svg>}
];
const defaults={notes:{status:"closed",maximized:false},counter:{status:"closed",maximized:false}};
function DemoWindow({id,app,value,onAction,active,onFocus,children}){
 const host=useRef(null),chrome=useRef(null),callback=useRef(onAction),[body,mountBody]=useState(null);
 callback.current=onAction;
 useLayoutEffect(()=>{
  const el=host.current;
  const c=createWindowChrome(el,{title:app.label,hidden:true},{variant:"floating-widget",resize:false,
    onAction:action=>callback.current(action)});
  c.header.tabIndex=-1;c.header.setAttribute("aria-label",app.label+" window");
  const glyph=document.createElement("span");glyph.className="demo-taskbar-window-icon";
  // The caption uses platform-authored glyph nodes, never interpolated markup.
  glyph.textContent=app.id==="notes"?"✎":"＋";
  chrome.current={c,glyph};mountBody(c.body);
  return()=>{el.replaceChildren();chrome.current=null;};
 },[app]);
 useLayoutEffect(()=>{
  const state=chrome.current;
  state?.c.update({title:app.label,icon:state.glyph,hidden:value.status!=="open",maximized:value.maximized});
 },[app,value]);
 return <section id={id} className={"demo-taskbar-window "+(active?"demo-taskbar-active":"")} data-app={app.id} ref={host} onPointerDown={onFocus} onFocusCapture={onFocus}>{body&&createPortal(children,body)}</section>;
}
export default function TaskbarWindows(){
 const shell=useRef(null),uid=useId(),[windows,setWindows]=useState(defaults),[active,setActive]=useState("");
 const [note,setNote]=useState("Write a note here. Minimize and restore it."),[count,setCount]=useState(0);
 const ids=Object.fromEntries(apps.map(a=>[a.id,uid+"-taskbar-"+a.id]));
 function focusApp(id,target){
  requestAnimationFrame(()=>{
   if(target==="launcher")shell.current?.querySelector('[data-di-taskbar-app="'+id+'"]')?.focus();
   else shell.current?.ownerDocument.getElementById(ids[id])?.querySelector(".di-window-head")?.focus({preventScroll:true});
  });
 }
 function launch(id){
  setWindows(prev=>({...prev,[id]:{...prev[id],status:"open"}}));setActive(id);focusApp(id,"header");
 }
 function act(id,action){
  setWindows(prev=>{
   const v=prev[id];
   return {...prev,[id]:action==="minimize"?{...v,status:"minimized"}:
     action==="close"?{status:"closed",maximized:false}: {...v,maximized:action==="maximize"}};
  });
  if(action==="minimize"||action==="close"){
   setActive(id===active?(apps.find(a=>a.id!==id&&windows[a.id].status==="open")?.id||""):active);
   focusApp(id,"launcher");
  }else setActive(id);
 }
 return <div ref={shell} className="demo-taskbar-workspace" aria-label="Taskbar workspace">
  <div className="demo-taskbar-stage">
   <p className="demo-taskbar-hint">Launch Notes or Counter below. Minimize either to its app button, then restore it without losing your work.</p>
   {apps.map(a=><DemoWindow key={a.id} id={ids[a.id]} app={a} value={windows[a.id]} active={active===a.id}
    onAction={x=>act(a.id,x)} onFocus={()=>setActive(a.id)}>
     {a.id==="notes"?<label className="demo-taskbar-app-content">Notes<textarea aria-label="Workspace note" value={note} onChange={e=>setNote(e.target.value)}/></label>:
      <div className="demo-taskbar-app-content"><output aria-live="polite" aria-label="Current count">{count}</output><div>
       <button type="button" onClick={()=>setCount(v=>v+1)}>Add one</button>{" "}
       <button type="button" onClick={()=>setCount(0)}>Reset</button>
      </div></div>}
   </DemoWindow>)}
  </div>
  <WorkspaceTaskbar label="Demo workspace apps" activeId={active}
   items={apps.map(a=>({id:a.id,label:a.label,icon:a.glyph,windowId:ids[a.id],status:windows[a.id].status}))}
   onActivate={item=>launch(item.id)}/>
 </div>;
}
