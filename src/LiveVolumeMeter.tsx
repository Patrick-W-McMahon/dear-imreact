import React,{useEffect,useId,useRef,useState} from "react";
import {VolumeMeter,type VolumeMeterVariant} from "./VolumeMeter.js";

export interface LiveVolumeMeterReading {
 /** Normalized level from 0 to 1. Null or a non-finite value means no reading. */
 level:number|null;
 label?:string;
}
export interface LiveVolumeMeterProps {
 /** Name of the CustomEvent that carries existing level data. */
 eventName:string;
 /** Event source. Defaults to the window that owns this component. */
 source?:EventTarget;
 /** When false, unsubscribe and show no reading. */
 enabled?:boolean;
 /** Change this when the displayed user, document or conversation changes to discard the previous reading. */
 contextKey?:string|number|null;
 /** Read an event. Return null to reject it. Defaults to CustomEvent detail with level and optional label. */
 readEvent?:(event:Event)=>LiveVolumeMeterReading|null|undefined;
 /** Clear a reading after this many milliseconds without another accepted event. Defaults to 650. */
 staleAfterMs?:number;
 label?:string;
 /** Styles offered by the selector. Pass an empty array to hide the selector. */
 variants?:readonly VolumeMeterVariant[];
 defaultVariant?:VolumeMeterVariant;
 /** Controlled meter style. */
 variant?:VolumeMeterVariant;
 onVariantChange?:(variant:VolumeMeterVariant)=>void;
 /** Optional localStorage key for remembering an uncontrolled style selection. */
 storageKey?:string;
 className?:string;
}
const names:Record<VolumeMeterVariant,string>={
 needle:"Needle",bar:"Bar",segments:"Segments",tuner:"Radio tuner",speedometer:"Speedometer",
 "color-horizontal":"Color Meter (Horizontal)","color-vertical":"Color Meter (Vertical)","ham-radio":"Ham Radio"
};
const defaultVariants:readonly VolumeMeterVariant[]=["needle","bar","segments"];

export function readVolumeMeterEvent(event:Event):LiveVolumeMeterReading|null {
 const detail=(event as CustomEvent).detail;
 if(!detail||typeof detail!=="object")return null;
 return {level:typeof detail.level==="number"?detail.level:null,label:typeof detail.label==="string"?detail.label:undefined};
}
/** Clamp a finite reading to the 0–1 display range and round it to whole percent. */
export function normalizeVolumeMeterLevel(level:unknown):number|null {
 return typeof level==="number"&&Number.isFinite(level)?Math.round(Math.max(0,Math.min(1,level))*100)/100:null;
}

type State={level:number|null;label:string|undefined;context:LiveVolumeMeterProps["contextKey"]};

/** Presentation-only meter fed by existing events. It never opens a microphone or controls playback. */
export function LiveVolumeMeter({eventName,source,enabled=true,contextKey,readEvent=readVolumeMeterEvent,
 staleAfterMs=650,label="Voice level",variants=defaultVariants,defaultVariant,variant,onVariantChange,storageKey,className}:LiveVolumeMeterProps){

 const root=useRef<HTMLDivElement>(null);
 const id=useId();
 const initial=defaultVariant??variants[0]??"needle";
 const [selected,setSelected]=useState<VolumeMeterVariant>(initial);
 const [state,setState]=useState<State>({level:null,label:undefined,context:contextKey});
 const [gate,setGate]=useState({contextKey,enabled,eventName,source});
 if(gate.contextKey!==contextKey||gate.enabled!==enabled||gate.eventName!==eventName||gate.source!==source){
  setGate({contextKey,enabled,eventName,source});
  setState({level:null,label:undefined,context:contextKey});
 }
 const latest=useRef({readEvent,contextKey,staleAfterMs,onVariantChange});
 useEffect(()=>{latest.current={readEvent,contextKey,staleAfterMs,onVariantChange};},[readEvent,contextKey,staleAfterMs,onVariantChange]);

 const variantsKey=variants.join(",");
 useEffect(()=>{
  if(!storageKey||variant!==undefined)return;
  try{
   const saved=root.current?.ownerDocument.defaultView?.localStorage.getItem(storageKey);
   if(saved&&variantsKey.split(",").includes(saved))setSelected(saved as VolumeMeterVariant);
  }catch{}
  // Controlled changes should not reread storage.
 },[storageKey,variantsKey]);

 useEffect(()=>{
  const node=root.current;
  if(!node)return;
  const doc=node.ownerDocument,win=doc.defaultView;
  const empty:State={level:null,label:undefined,context:contextKey};
  setState(empty);
  if(!enabled||!win)return;
  const target=source??win;
  let visible=typeof win.IntersectionObserver!=="function";
  let subscribed=false,disposed=false,left=false;
  let frame=0,hasFrame=false,expiry=0;
  let reading=empty;
  const draw=()=>{
   hasFrame=false;
   if(!disposed)setState(reading);
  };
  const schedule=()=>{
   if(!hasFrame){hasFrame=true;frame=win.requestAnimationFrame(draw);}
  };
  const reset=()=>{
   win.clearTimeout(expiry);expiry=0;
   if(hasFrame){win.cancelAnimationFrame(frame);hasFrame=false;}
   reading=empty;
   if(!disposed)setState(empty);
  };
  const feed=(event:Event)=>{
   if(disposed||!subscribed||latest.current.contextKey!==contextKey)return;
   if(doc.hidden||!visible||!node.isConnected){reset();return;}
   const next=latest.current.readEvent(event);
   const level=normalizeVolumeMeterLevel(next?.level);
   win.clearTimeout(expiry);expiry=0;
   const nextLabel=level===null?undefined:next?.label;
   if(reading.level!==level||reading.label!==nextLabel){
    reading={level,label:nextLabel,context:contextKey};schedule();
   }
   if(level!==null){
    const delay=latest.current.staleAfterMs;
    expiry=win.setTimeout(reset,Number.isFinite(delay)&&delay>0?delay:650);
   }
  };
  const sync=()=>{
   const on=!disposed&&!left&&visible&&!doc.hidden&&node.isConnected;
   if(on===subscribed)return;
   subscribed=on;
   if(on)target.addEventListener(eventName,feed);
   else {target.removeEventListener(eventName,feed);reset();}
  };
  const hide=()=>{left=true;sync();};
  const show=()=>{left=false;sync();};
  const observer=typeof win.IntersectionObserver==="function"?new win.IntersectionObserver(entries=>{
   const entry=entries[entries.length-1];
   visible=!!entry?.isIntersecting;
   sync();
  }):null;
  observer?.observe(node);
  doc.addEventListener("visibilitychange",sync);
  win.addEventListener("pagehide",hide);
  win.addEventListener("pageshow",show);
  sync();
  return()=>{
   disposed=true;
   target.removeEventListener(eventName,feed);
   doc.removeEventListener("visibilitychange",sync);
   win.removeEventListener("pagehide",hide);
   win.removeEventListener("pageshow",show);
   observer?.disconnect();
   win.clearTimeout(expiry);
   if(hasFrame)win.cancelAnimationFrame(frame);
  };
 },[eventName,source,enabled,contextKey]);

 const current=variant??selected;
 const shown=enabled&&state.context===contextKey?state:null;
 return <div ref={root} className={["di-live-volume-meter",className].filter(Boolean).join(" ")}>
  {variants.length>0&&<label className="di-live-volume-meter-style" htmlFor={id}>Meter style
   <select id={id} value={current} onChange={e=>{
    const next=variants.find(v=>v===e.target.value);
    if(!next)return;
    if(variant===undefined){
     setSelected(next);
     if(storageKey)try{root.current?.ownerDocument.defaultView?.localStorage.setItem(storageKey,next);}catch{}
    }
    latest.current.onVariantChange?.(next);
   }}>
    {(variants.includes(current)?variants:[current,...variants]).map(v=><option key={v} value={v}>{names[v]}</option>)}
   </select>
  </label>}
  <VolumeMeter level={shown?.level??null} label={shown?.label??label} variant={current} showReading/>
 </div>;
}
