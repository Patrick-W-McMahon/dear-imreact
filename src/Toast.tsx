import {useEffect,useRef,useState,type FocusEvent,type KeyboardEvent,type ReactNode} from "react";

export const toastPositions = [
 ["top-left","Top left"],["top-center","Top centre"],["top-right","Top right"],
 ["bottom-left","Bottom left"],["bottom-center","Bottom centre"],["bottom-right","Bottom right"],
] as const;
export type ToastPosition = typeof toastPositions[number][0];
export type ToastSeverity = "info"|"success"|"warning"|"error";
export type ToastProgress = {placement?:"top"|"bottom"; style?:"solid"|"segments"|"line"};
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
function segmentClip(removed:number,rtl:boolean){
  return rtl?"inset(0 0 0 "+removed+"%)":"inset(0 "+removed+"% 0 0)";
}
function Card({item,onDismiss}: {item:ToastItem;onDismiss:ToastViewportProps["onDismiss"]}) {
  const [hover,setHover]=useState(false), [focus,setFocus]=useState(false);
  const cb=useRef(onDismiss), time=toastDuration(item.timeoutMs);
  const fill=useRef<HTMLSpanElement>(null),stop=useRef<(()=>void)|null>(null);
  const timer=useRef({id:item.id,left:time,total:time,done:false});
  if(timer.current.id!==item.id)timer.current={id:item.id,left:time,total:time,done:false};
  useEffect(()=>{cb.current=onDismiss;},[onDismiss]);
  const hasProgress=time!==0&&item.progress!=null;
  const segmented=item.progress?.style==="segments";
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
    paint(amount());
    if(hover||focus)return;
    const started=performance.now();
    const animation=segmented?node?.animate?.(
      [{clipPath:segmentClip(0,rtl)},{clipPath:segmentClip(100,rtl)}],
      {duration:total,fill:"forwards",easing:"steps("+toastSegmentCount+",end)"}
    ):node?.animate?.(
      [{transform:"scaleX("+amount()+")"},{transform:"scaleX(0)"}],
      {duration:Math.max(0,saved.left),fill:"forwards",easing:"linear"}
    );
    if(segmented&&animation)animation.currentTime=total-saved.left;
    const timeout=setTimeout(()=>{
      if(saved.done)return;
      saved.done=true;
      paint(0);
      animation?.cancel();
      cb.current(item.id,"timeout");
    },Math.max(0,saved.left));
    let stopped=false;
    const cleanup=()=>{
      if(stopped)return;
      stopped=true;
      clearTimeout(timeout);
      saved.left=Math.max(0,saved.left-(performance.now()-started));
      if(!saved.done)paint(amount());
      animation?.cancel();
    };
    stop.current=cleanup;
    return ()=>{cleanup();if(stop.current===cleanup)stop.current=null;};
  },[item.id,time,hover,focus,hasProgress,segmented]);
  function dismiss(){
    if(timer.current.done)return;
    stop.current?.();timer.current.done=true;cb.current(item.id,"manual");
  }
  const severity=item.severity||"info",position=item.progress?.placement==="top"?"top":"bottom";
  return <div className="di-toast-card" data-severity={severity} data-progress={hasProgress?position:undefined} data-icon={item.icon?.kind}
    onPointerEnter={e=>{if(e.pointerType==="mouse")setHover(true);}}
    onPointerLeave={()=>setHover(false)} onFocus={()=>setFocus(true)}
    onBlur={(e:FocusEvent<HTMLDivElement>)=>{if(!e.currentTarget.contains(e.relatedTarget))setFocus(false);}}>
    {item.icon?<span className="di-toast-icon" aria-hidden="true">{item.icon.kind==="severity"?severityIcon[severity]:item.icon.content}</span>:<i className="di-toast-dot" aria-hidden="true"/>}
    <div className="di-toast-copy"><b>{item.title}</b>{item.detail&&<small>{item.detail}</small>}{item.content!=null&&<div className="di-toast-content" tabIndex={0} role="group" aria-label={"Details: "+item.title}>{item.content}</div>}</div>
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