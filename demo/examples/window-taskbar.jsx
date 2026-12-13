import React,{useId,useLayoutEffect,useRef,useState} from "react";
import {createPortal} from "react-dom";
import {createWindowChrome,WorkspaceTaskbar} from "dear-imreact";

const apps=[
 {id:"notes",label:"Notes",glyph:<svg viewBox="0 0 24 24"><path d="M6 4h12v16H6zM9 8h6M9 12h6M9 16h4"/></svg>},
 {id:"counter",label:"Counter",glyph:<svg viewBox="0 0 24 24"><path d="M5 4h14v16H5zM8 8h8M9 13h2m-1-1v2m3 2h3"/></svg>}
];
const defaults={notes:{status:"closed",maximized:false},counter:{status:"closed",maximized:false}};
function DemoWindow({id,app,value,onAction,active,onFocus,children}){
 const host=useRef(null),chrome=useRef(null),current=useRef(null),[body,mountBody]=useState(null);
 const [position,setPosition]=useState(null),[moving,setMoving]=useState(false);
 current.current={value,onAction};
 useLayoutEffect(()=>{
  const el=host.current;
  let drag=null;
  const view=el.ownerDocument.defaultView;
  function placement(){
   const stage=el.parentElement;
   if(!stage||el.hidden||current.current.value.maximized)return null;
   return {x:el.offsetLeft,y:el.offsetTop,maxX:Math.max(0,stage.clientWidth-el.offsetWidth),
    maxY:Math.max(0,stage.clientHeight-el.offsetHeight)};
  }
  function place(x,y,p){setPosition({x:Math.min(p.maxX,Math.max(0,x)),y:Math.min(p.maxY,Math.max(0,y))});}
  const c=createWindowChrome(el,{title:app.label,hidden:true},{variant:"floating-widget",resize:false,keyboardMove:true,
    dragLabel:app.label+" window. Use arrow keys to move; hold Shift for larger steps.",
    onAction:action=>current.current.onAction(action),
    onTitlePointerDown:event=>{
     const p=placement();
     if(!p||event.button!==0||!event.isPrimary||drag)return;
     c.header.focus({preventScroll:true});
     c.header.setPointerCapture(event.pointerId);
     drag={id:event.pointerId,x:event.clientX,y:event.clientY,p};
     setMoving(true);event.preventDefault();
    },
    onTitleKeyDown:event=>{
     if(event.altKey||event.ctrlKey||event.metaKey)return;
     const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[event.key];
     const p=delta&&placement();
     if(!p)return;
     event.preventDefault();
     const step=event.shiftKey?24:8;
     place(p.x+delta[0]*step,p.y+delta[1]*step,p);
    }
  });
  function cancelDrag(){
   if(!drag)return;
   drag=null;setMoving(false);
  }
  function move(event){
   if(event.pointerId!==drag?.id)return;
   if(event.type==="pointermove"&&event.pointerType==="mouse"&&!(event.buttons&1)){
    cancelDrag();return;
   }
   const p=placement();
   if(p)place(drag.p.x+event.clientX-drag.x,drag.p.y+event.clientY-drag.y,p);
  }
  function stop(event){
   if(drag?.id!==event.pointerId)return;
   if(event.type==="pointerup")move(event);
   cancelDrag();
  }
  // Keep tracking the pointer if capture drops while the primary button is held.
  view.addEventListener("pointermove",move,true);
  view.addEventListener("pointerup",stop,true);
  view.addEventListener("pointercancel",stop,true);
  view.addEventListener("blur",cancelDrag);
  const glyph=document.createElement("span");glyph.className="demo-taskbar-window-icon";
  // The caption uses platform-authored glyph nodes, never interpolated markup.
  glyph.textContent=app.id==="notes"?"✎":"＋";
  chrome.current={c,glyph};mountBody(c.body);
  return()=>{
   view.removeEventListener("pointermove",move,true);
   view.removeEventListener("pointerup",stop,true);
   view.removeEventListener("pointercancel",stop,true);
   view.removeEventListener("blur",cancelDrag);
   el.replaceChildren();chrome.current=null;
  };
 },[app]);
 useLayoutEffect(()=>{
  const state=chrome.current;
  state?.c.update({title:app.label,icon:state.glyph,hidden:value.status!=="open",maximized:value.maximized,moving});
 },[app,value,moving]);
 return <section id={id} className={["demo-taskbar-window","di-window","di-window--floating-widget",active&&"demo-taskbar-active",moving&&"di-window-moving",value.maximized&&"di-window-maximized"].filter(Boolean).join(" ")} data-app={app.id} style={position?{"--demo-window-x":position.x+"px","--demo-window-y":position.y+"px"}:undefined} ref={host} onPointerDown={onFocus} onFocusCapture={onFocus}>{body&&createPortal(children,body)}</section>;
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
   <p className="demo-taskbar-hint">Launch Notes or Counter below. Drag the title bar, or focus it and use the arrow keys. Minimize either app to the taskbar without losing your work.</p>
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
