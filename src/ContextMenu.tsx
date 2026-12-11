import React,{useEffect,useId,useRef,useState} from "react";
import {createPortal} from "react-dom";

export interface ContextMenuItem {
  id:string;
  label:string;
  onSelect:()=>void;
  disabled?:boolean;
}

export interface ContextMenuProps {
  children:React.ReactNode;
  items:readonly ContextMenuItem[];
  /** Accessible name for the popup; the trigger keeps the name of its content. */
  label?:string;
  className?:string;
}

type Point={x:number;y:number};
const edge=6;
const entrySelector="button[role=menuitem]:not(:disabled)";

function focusInside(menu:HTMLDivElement,index:number){
  const entries=Array.from(menu.querySelectorAll<HTMLButtonElement>(entrySelector));
  if(entries.length) entries[(index+entries.length)%entries.length]?.focus();
  else menu.focus();
}

/** Attach a context menu to focusable content without clipping it inside a panel. */
export function ContextMenu({children,items,label="Context menu",className}:ContextMenuProps){
  const id=useId();
  const host=useRef<HTMLDivElement>(null);
  const menu=useRef<HTMLDivElement>(null);
  const previousFocus=useRef<HTMLElement|null>(null);
  const [position,setPosition]=useState<Point|null>(null);
  const open=position!==null&&items.length>0;
  const doc=host.current?.ownerDocument;

  function dismiss(restoreFocus:boolean){
    setPosition(null);
    if(restoreFocus){
      const target=previousFocus.current;
      (target?.isConnected?target:host.current)?.focus();
    }
  }

  function show(point:Point){
    const active=host.current?.ownerDocument.activeElement;
    if(!open||!menu.current?.contains(active??null)){
      previousFocus.current=active&&host.current?.contains(active)
        ?active as HTMLElement:host.current;
    }
    setPosition(point);
  }

  useEffect(()=>{
    if(!open||!position||!doc) return;
    const element=menu.current;
    const window=doc.defaultView;
    if(!element||!window) return;
    const bounds=element.getBoundingClientRect();
    element.style.left=Math.max(edge,Math.min(position.x,window.innerWidth-bounds.width-edge))+"px";
    element.style.top=Math.max(edge,Math.min(position.y,window.innerHeight-bounds.height-edge))+"px";
    element.style.visibility="visible";
    focusInside(element,0);

    const outside=(event:PointerEvent)=>{
      if(!element.contains(event.target as Node)) setPosition(null);
    };
    const scroll=(event:Event)=>{
      if(!element.contains(event.target as Node)) dismiss(element.contains(doc.activeElement));
    };
    const resize=()=>dismiss(element.contains(doc.activeElement));
    const blur=()=>setPosition(null);
    doc.addEventListener("pointerdown",outside,true);
    doc.addEventListener("scroll",scroll,true);
    window.addEventListener("resize",resize);
    window.addEventListener("blur",blur);
    return ()=>{
      doc.removeEventListener("pointerdown",outside,true);
      doc.removeEventListener("scroll",scroll,true);
      window.removeEventListener("resize",resize);
      window.removeEventListener("blur",blur);
    };
  },[open,position,doc]);

  useEffect(()=>{
    if(!items.length) setPosition(null);
  },[items.length]);

  if(!items.length) return <>{children}</>;
  return <div ref={host} className={["di-context-host",className].filter(Boolean).join(" ")}
    tabIndex={0} aria-haspopup="menu" aria-expanded={open} aria-controls={open?id:undefined}
    onContextMenu={event=>{
      if(event.defaultPrevented) return;
      event.preventDefault();
      event.stopPropagation();
      const rect=event.currentTarget.getBoundingClientRect();
      show(event.clientX===0&&event.clientY===0&&!event.button
        ?{x:rect.left,y:rect.bottom}:{x:event.clientX,y:event.clientY});
    }}
    onKeyDown={event=>{
      if(event.defaultPrevented||!(event.key==="ContextMenu"||event.key==="F10"&&event.shiftKey)) return;
      event.preventDefault();
      event.stopPropagation();
      const rect=event.currentTarget.getBoundingClientRect();
      show({x:rect.left,y:rect.bottom});
    }}>
    {children}
    {open&&position&&doc?.body?createPortal(<div ref={menu} id={id}
      role="menu" aria-label={label} className="di-context-menu" tabIndex={-1}
      style={{left:position.x,top:position.y,visibility:"hidden"}}
      onContextMenu={event=>{event.preventDefault();event.stopPropagation();}}
      onBlur={event=>{
        if(event.relatedTarget&&!event.currentTarget.contains(event.relatedTarget)) dismiss(false);
      }}
      onKeyDown={event=>{
        event.stopPropagation();
        const entries=Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>(entrySelector));
        const current=entries.indexOf(event.target as HTMLButtonElement);
        switch(event.key){
          case "Escape":event.preventDefault();dismiss(true);break;
          // Restore the trigger before the browser performs normal forward/backward tabbing.
          case "Tab":dismiss(true);break;
          case "ArrowDown":event.preventDefault();focusInside(event.currentTarget,current+1);break;
          case "ArrowUp":event.preventDefault();focusInside(event.currentTarget,current<0?entries.length-1:current-1);break;
          case "Home":event.preventDefault();focusInside(event.currentTarget,0);break;
          case "End":event.preventDefault();focusInside(event.currentTarget,entries.length-1);break;
        }
      }}>
      {items.map(item=><button key={item.id} type="button" role="menuitem" tabIndex={-1}
        disabled={item.disabled} onClick={()=>{dismiss(true);item.onSelect();}}>{item.label}</button>)}
    </div>,doc.body):null}
  </div>;
}
