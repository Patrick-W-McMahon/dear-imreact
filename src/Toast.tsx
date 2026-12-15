import {useEffect,useRef,useState,type FocusEvent,type KeyboardEvent,type ReactNode} from "react";

export const toastPositions = [
 ["top-left","Top left"],["top-center","Top centre"],["top-right","Top right"],
 ["bottom-left","Bottom left"],["bottom-center","Bottom centre"],["bottom-right","Bottom right"],
] as const;
export type ToastPosition = typeof toastPositions[number][0];
export type ToastSeverity = "info"|"success"|"warning"|"error";
export type ToastProgress = {placement?:"top"|"bottom"; style?:"solid"|"segments"|"line"|"numeric"};
export type ToastIcon = {kind:"severity"}|{kind:"custom";content:ReactNode};
export interface ToastItem {
  id:string; title:string; detail?:string; severity?:ToastSeverity; timeoutMs?:number;
  /** Trusted React content; use announcement to summarize it in the live region. */
  content?:ReactNode; announcement?:string;
  /** Decorative; put essential information in the title or body. */
  icon?:ToastIcon;
  /** Visual remaining time; not rendered for sticky notifications. */
  progress?:ToastProgress;
}
const severityIcon:Record<ToastSeverity,string>={info:"ℹ",success:"✓",warning:"!",error:"×"};
export const normalizeToastPosition = (v:unknown):ToastPosition=>toastPositions.find(([code])=>code===v)?.[0]??"top-center";
export const toastDuration = (ms?:number)=>ms===0?0:typeof ms==="number"&&Number.isFinite(ms)?Math.max(250,Math.min(120000,ms)):3500;

export interface ToastViewportProps {
  items:readonly ToastItem[];
  position?:ToastPosition;
  onDismiss:(id:string,reason:"manual"|"timeout")=>void;
  label?:string;
}
const toastSegmentCount=20;
const toastZeroHoldMs=140; // let the number reach zero before removing the toast
function segmentClip(removed:number,rtl:boolean){
  return rtl?"inset(0 0 0 "+removed+"%)":"inset(0 "+removed+"% 0 0)";
}
function Card({item,onDismiss}: {item:ToastItem;onDismiss:ToastViewportProps["onDismiss"]}) {
  const [hover,setHover]=useState(false), [focus,setFocus]=useState(false);
  const [hidden,setHidden]=useState(()=>typeof document!=="undefined"&&document.hidden);
  const cb=useRef(onDismiss), time=toastDuration(item.timeoutMs);
  const fill=useRef<HTMLSpanElement>(null),readout=useRef<HTMLSpanElement>(null),stop=useRef<(()=>void)|null>(null);
  const timer=useRef({id:item.id,left:time,total:time,done:false});
  if(timer.current.id!==item.id)timer.current={id:item.id,left:time,total:time,done:false};
  useEffect(()=>{cb.current=onDismiss;},[onDismiss]);
  const hasNumber=time!==0&&item.progress?.style==="numeric";
  const hasProgress=time!==0&&item.progress!=null&&!hasNumber;
  const segmented=item.progress?.style==="segments";
  useEffect(()=>{
    if(typeof document==="undefined"||time===0)return;
    const visibility=()=>{if(document.hidden)stop.current?.();setHidden(document.hidden);};
    document.addEventListener("visibilitychange",visibility);visibility();
    return ()=>document.removeEventListener("visibilitychange",visibility);
  },[time]);
  useEffect(()=>{
    const saved=timer.current,node=fill.current;
    if(time===0||saved.done)return;
    const total=saved.total||time;
    const amount=()=>Math.max(0,Math.min(1,saved.left/total));
    const rtl=node?.matches(":dir(rtl)")??false;
    const paint=(remaining:number)=>{
      if(!node)return;
      node.style.transform=segmented?"":"scaleX("+remaining+")";
      const removed=Math.floor((1-remaining)*toastSegmentCount+1e-9)*100/toastSegmentCount;
      node.style.clipPath=segmented?segmentClip(removed,rtl):"";
    };
    const number=readout.current;
    const paintNumber=(ms:number)=>{
      if(!number)return;
      const label=String(Math.ceil(Math.max(0,ms)/1000));
      if(number.textContent!==label)number.textContent=label;
    };
    paint(amount());paintNumber(saved.left);
    if(hover||focus||hidden||document.hidden)return;
    const started=performance.now();
    const animation=segmented?node?.animate?.(
      [{clipPath:segmentClip(0,rtl)},{clipPath:segmentClip(100,rtl)}],
      {duration:total,fill:"forwards",easing:"steps("+toastSegmentCount+",end)"}
    ):node?.animate?.(
      [{transform:"scaleX("+amount()+")"},{transform:"scaleX(0)"}],
      {duration:Math.max(0,saved.left),fill:"forwards",easing:"linear"}
    );
    if(segmented&&animation)animation.currentTime=total-saved.left;
    const remaining=()=>Math.max(0,saved.left-(performance.now()-started));
    let numberTick:ReturnType<typeof setTimeout>|undefined,doneTick:ReturnType<typeof setTimeout>|undefined;
    const tickNumber=()=>{
      if(document.hidden||saved.done)return;
      const left=remaining();paintNumber(left);
      if(left>0)numberTick=setTimeout(tickNumber,Math.max(8,left%1000||1000));
    };
    if(number)tickNumber();
    const timeout=setTimeout(()=>{
      if(document.hidden||saved.done)return;
      paint(0);paintNumber(0);animation?.cancel();
      const finish=()=>{
        if(document.hidden||saved.done)return;
        saved.done=true;cb.current(item.id,"timeout");
      };
      if(number)doneTick=setTimeout(finish,toastZeroHoldMs);else finish();
    },Math.max(0,saved.left));
    let stopped=false;
    const cleanup=()=>{
      if(stopped)return;
      stopped=true;
      clearTimeout(timeout);clearTimeout(numberTick);clearTimeout(doneTick);
      saved.left=remaining();
      if(!saved.done){paint(amount());paintNumber(saved.left);}
      animation?.cancel();
    };
    stop.current=cleanup;
    return ()=>{cleanup();if(stop.current===cleanup)stop.current=null;};
  },[item.id,time,hover,focus,hidden,hasProgress,hasNumber,segmented]);
  function dismiss(){
    if(timer.current.done)return;
    stop.current?.();timer.current.done=true;cb.current(item.id,"manual");
  }
  const severity=item.severity||"info",position=item.progress?.placement==="top"?"top":"bottom";
  return <div className="di-toast-card" data-severity={severity} data-progress={hasProgress?position:undefined} data-countdown={hasNumber||undefined} data-icon={item.icon?.kind}
    onPointerEnter={e=>{if(e.pointerType==="mouse"){stop.current?.();setHover(true);}}}
    onPointerLeave={()=>setHover(false)} onFocus={(e)=>{if(!e.currentTarget.contains(e.relatedTarget)){stop.current?.();setFocus(true);}}}
    onBlur={(e:FocusEvent<HTMLDivElement>)=>{if(!e.currentTarget.contains(e.relatedTarget))setFocus(false);}}>
    {item.icon?<span className="di-toast-icon" aria-hidden="true">{item.icon.kind==="severity"?severityIcon[severity]:item.icon.content}</span>:<i className="di-toast-dot" aria-hidden="true"/>}
    <div className="di-toast-copy"><b>{item.title}</b>{item.detail&&<small>{item.detail}</small>}{item.content!=null&&<div className="di-toast-content" tabIndex={0} role="group" aria-label={"Details: "+item.title}>{item.content}</div>}</div>
    {hasNumber&&<span className="di-toast-countdown" aria-hidden="true"><span ref={readout}>{Math.ceil(time/1000)}</span>s</span>}
    <button type="button" className="di-toast-dismiss" aria-label={"Dismiss notification: "+item.title} onClick={dismiss}>×</button>
    {hasProgress&&<span aria-hidden="true" className="di-toast-progress" data-placement={position} data-style={item.progress?.style||"solid"}><span ref={fill}/></span>}
  </div>;
}
export function ToastViewport({items,position="top-center",onDismiss,label="Notifications"}:ToastViewportProps) {
  const existing=useRef(new Set<string>());
  const [batch,setBatch]=useState<readonly ToastItem[]>([]);
  const seenNow=new Set<string>();
  const unique=items.filter(i=>i.id&&!seenNow.has(i.id)&&!!seenNow.add(i.id));
  useEffect(()=>{
    const added=unique.filter(i=>!existing.current.has(i.id));
    existing.current=new Set(unique.map(i=>i.id));
    if(added.length)setBatch(added);
  },[items]);
  const order=normalizeToastPosition(position);
  const visual=order.startsWith("bottom")?[...unique].reverse():unique;
  return <section className="di-toast-viewport" data-position={order} aria-label={label}>
    <div className="di-toast-sr" role="status" aria-atomic="true">{batch.filter(i=>i.severity!=="error").map(i=><span key={i.id}>{i.title}{(i.announcement??i.detail)?". "+(i.announcement??i.detail):""}{" "}</span>)}</div>
    <div className="di-toast-sr" role="alert" aria-atomic="true">{batch.filter(i=>i.severity==="error").map(i=><span key={i.id}>{i.title}{(i.announcement??i.detail)?". "+(i.announcement??i.detail):""}{" "}</span>)}</div>
    {visual.map(item=><Card key={item.id} item={item} onDismiss={onDismiss}/>)}
  </section>;
}
export interface ToastPositionPickerProps {
  value:ToastPosition;
  onChange:(v:ToastPosition)=>void;
  label?:string;
  disabled?:boolean;
}
export function ToastPositionPicker({value,onChange,label="Notification position",disabled}:ToastPositionPickerProps) {
  const refs=useRef<Array<HTMLButtonElement|null>>([]);
  function move(e:KeyboardEvent<HTMLButtonElement>,i:number){
    const n=toastPositions.length;
    const at=e.key==="ArrowRight"?(i+1)%n:e.key==="ArrowLeft"?(i+n-1)%n:
      e.key==="ArrowUp"||e.key==="ArrowDown"?(i+3)%n:e.key==="Home"?0:e.key==="End"?n-1:-1;
    if(at<0||disabled)return;
    e.preventDefault();
    onChange(toastPositions[at][0]);
    refs.current[at]?.focus();
  }
  const selected=normalizeToastPosition(value);
  return <div className="di-toast-position-picker" role="radiogroup" aria-label={label} aria-disabled={disabled||undefined}>
    {toastPositions.map(([pos,name],i)=><button key={pos} type="button" role="radio"
      aria-checked={pos===selected} tabIndex={pos===selected?0:-1} disabled={disabled}
      ref={node=>{refs.current[i]=node;}} onKeyDown={e=>move(e,i)} onClick={()=>onChange(pos)}>{name}</button>)}
  </div>;
}
