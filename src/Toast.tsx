import {useEffect,useRef,useState,type FocusEvent,type KeyboardEvent} from "react";

export const toastPositions = [
 ["top-left","Top left"],["top-center","Top centre"],["top-right","Top right"],
 ["bottom-left","Bottom left"],["bottom-center","Bottom centre"],["bottom-right","Bottom right"],
] as const;
export type ToastPosition = typeof toastPositions[number][0];
export type ToastSeverity = "info"|"success"|"warning"|"error";
export interface ToastItem {id:string; title:string; detail?:string; severity?:ToastSeverity; timeoutMs?:number}
export const normalizeToastPosition = (v:unknown):ToastPosition=>toastPositions.find(([code])=>code===v)?.[0]??"top-center";
export const toastDuration = (ms?:number)=>ms===0?0:typeof ms==="number"&&Number.isFinite(ms)?Math.max(250,Math.min(120000,ms)):3500;

export interface ToastViewportProps {
  items:readonly ToastItem[];
  position?:ToastPosition;
  onDismiss:(id:string,reason:"manual"|"timeout")=>void;
  label?:string;
}
function Card({item,onDismiss}: {item:ToastItem;onDismiss:ToastViewportProps["onDismiss"]}) {
  const [hover,setHover]=useState(false), [focus,setFocus]=useState(false);
  const cb=useRef(onDismiss), time=toastDuration(item.timeoutMs);
  const timer=useRef({id:item.id,left:time,done:false});
  if(timer.current.id!==item.id)timer.current={id:item.id,left:time,done:false};
  useEffect(()=>{cb.current=onDismiss;},[onDismiss]);
  useEffect(()=>{
    if(time===0||hover||focus||timer.current.done)return;
    const saved=timer.current, started=performance.now();
    const t=setTimeout(()=>{if(saved.done)return;saved.done=true;cb.current(item.id,"timeout");},Math.max(0,saved.left));
    return ()=>{clearTimeout(t);saved.left=Math.max(0,saved.left-(performance.now()-started));};
  },[item.id,time,hover,focus]);
  function dismiss(){
    if(timer.current.done)return;
    timer.current.done=true;cb.current(item.id,"manual");
  }
  return <div className="di-toast-card" data-severity={item.severity||"info"}
    onPointerEnter={e=>{if(e.pointerType==="mouse")setHover(true);}}
    onPointerLeave={()=>setHover(false)} onFocus={()=>setFocus(true)}
    onBlur={(e:FocusEvent<HTMLDivElement>)=>{if(!e.currentTarget.contains(e.relatedTarget))setFocus(false);}}>
    <i className="di-toast-dot" aria-hidden="true"/>
    <div className="di-toast-copy"><b>{item.title}</b>{item.detail&&<small>{item.detail}</small>}</div>
    <button type="button" className="di-toast-dismiss" aria-label={"Dismiss notification: "+item.title} onClick={dismiss}>×</button>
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
    <div className="di-toast-sr" role="status" aria-atomic="true">{batch.filter(i=>i.severity!=="error").map(i=><span key={i.id}>{i.title}{i.detail?". "+i.detail:""}{" "}</span>)}</div>
    <div className="di-toast-sr" role="alert" aria-atomic="true">{batch.filter(i=>i.severity==="error").map(i=><span key={i.id}>{i.title}{i.detail?". "+i.detail:""}{" "}</span>)}</div>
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