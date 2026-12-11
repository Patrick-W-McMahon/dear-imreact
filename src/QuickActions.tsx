import React,{useId,useRef,useState} from "react";

export interface QuickAction {
  id:string;
  label:string;
  icon:React.ReactNode;
  onAction:()=>void;
  disabled?:boolean;
  pressed?:boolean;
}
export interface QuickActionsProps {
  children:React.ReactNode;
  actions:readonly QuickAction[];
  label?:string;
  presentation?:"adjacent"|"overlay";
  side?:"start"|"end";
  className?:string;
}

/** Wrap any content to attach an independent, accessible action rail. */
export function QuickActions({children,actions,label="Quick actions",side="end",presentation="adjacent",className}:QuickActionsProps){
  const id=useId();
  const trigger=useRef<HTMLButtonElement>(null);
  const [open,setOpen]=useState(false);
  const [hovering,setHovering]=useState(false);
  const [focused,setFocused]=useState(false);
  const [dismissed,setDismissed]=useState(false);
  const showing=!dismissed&&(open||hovering||focused);
  if(!actions.length)return <>{children}</>;
  return <div className={["di-action-host",className].filter(Boolean).join(" ")}
    data-side={side} data-presentation={presentation} data-showing={showing} data-dismissed={dismissed}
    onPointerEnter={e=>{if(e.pointerType==="mouse"&&e.currentTarget.ownerDocument.defaultView?.matchMedia("(hover:hover) and (min-width:621px)").matches){setHovering(true);setDismissed(false);}}}
    onPointerLeave={()=>setHovering(false)}
    onFocus={e=>{if(e.target.matches(":focus-visible"))setFocused(true);}}
    onBlur={e=>{
      if(!e.currentTarget.contains(e.relatedTarget)){
        setFocused(false);setOpen(false);setDismissed(false);
      }
    }}
    onKeyDown={e=>{
      if(e.key==="Escape"&&showing){
        e.stopPropagation();setOpen(false);setFocused(false);setDismissed(true);
        trigger.current?.focus();
      }
    }}>
    {children}
    <button type="button" ref={trigger} className="di-action-trigger"
      aria-label={label} aria-controls={id} aria-expanded={showing}
      onClick={()=>{const pin=!showing;setOpen(pin);setDismissed(!pin);}}>
      <span aria-hidden="true">&#8943;</span>
    </button>
    <div id={id} role="group" aria-label={label} className="di-action-rail">
      {actions.map(action=><button type="button" key={action.id}
        aria-label={action.label} title={action.label} disabled={action.disabled}
        aria-pressed={action.pressed} onClick={action.onAction}>
        <span aria-hidden="true">{action.icon}</span>
      </button>)}
    </div>
  </div>;
}
