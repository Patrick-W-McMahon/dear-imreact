import {useEffect,useMemo,useRef,useState,type CSSProperties} from "react";
import {clampUnit,lineStarts,minimapPath} from "./codeNavigation.js";

import {tokenizeCode,type CodeSyntaxColors} from "./codeSyntax.js";
export type {CodeSyntaxColors,CodeTokenKind} from "./codeSyntax.js";

export interface CodeViewProps {
 value:string;
 mode?:"view"|"edit";
 onChange?:(value:string)=>void;
 label?:string;
 /** Used to choose readable syntax tones for supported languages. */
 language?:string;
 /** Per-token colors; omitted entries follow the current color scheme. */
 syntaxColors?:CodeSyntaxColors;
 wrap?:boolean;
 rows?:number;
 showCopy?:boolean;
 /** Show logical line numbers. For large wrapped documents use no-wrap to show the gutter. */
 lineNumbers?:boolean;
 /** Show a bounded, interactive scroll overview on the right. */
 minimap?:boolean;
 className?:string;
}

const MAX_WRAPPED_GUTTER_CHARS=250_000;
const MAX_VISIBLE_NUMBERS=160;
type GutterRow={line:number;top:number;lineHeight:number};

/** Treats code as text. The caller owns the document, mode, and any execution. */
export function CodeView({value,mode="view",onChange,label="Code",language,syntaxColors,wrap=true,rows=9,showCopy=true,lineNumbers=false,minimap=false,className}:CodeViewProps){
 const code=useRef<HTMLElement>(null),viewer=useRef<HTMLPreElement>(null),editor=useRef<HTMLTextAreaElement>(null);
 const mirror=useRef<HTMLDivElement>(null),rail=useRef<HTMLDivElement>(null),marker=useRef<HTMLSpanElement>(null);
 const drag=useRef<number|null>(null),lastRows=useRef("");
 const [gutter,setGutter]=useState<GutterRow[]>([]);
 const [status,setStatus]=useState("");
 const version=useRef(0);
 const aids=lineNumbers||minimap, showNumbers=lineNumbers&&(!wrap||value.length<=MAX_WRAPPED_GUTTER_CHARS);
 const measuredSource=useMemo(()=>showNumbers&&wrap&&mode==="edit"?value.replace(/\r\n?/g,"\n"):value,[mode,showNumbers,value,wrap]);
 const offsets=useMemo(()=>aids?lineStarts(measuredSource):[0],[aids,measuredSource]);
 const outline=useMemo(()=>minimap?minimapPath(measuredSource,offsets):"",[measuredSource,minimap,offsets]);
 const tokens=useMemo(()=>mode==="view"?tokenizeCode(value,language):null,[mode,value,language]);
 const palette=syntaxColors?Object.fromEntries(Object.entries(syntaxColors).map(([key,color])=>["--di-code-syntax-"+key,color])) as CSSProperties:undefined;
 const scrollElement=()=>mode==="edit"?editor.current:viewer.current;

 useEffect(()=>{version.current++;setStatus("");},[value,mode]);
 useEffect(()=>{
  if(!aids)return;
  const element=mode==="edit"?editor.current:viewer.current;
  const win=element?.ownerDocument.defaultView;
  if(!element||!win)return;
  let frame=0;
  const update=()=>{
   frame=0;
   const scroll=element.scrollTop, height=element.clientHeight, span=element.scrollHeight;
   if(marker.current&&rail.current){
    marker.current.style.top=(span?scroll/span*100:0)+"%";
    marker.current.style.height=(span?Math.min(100,height/span*100):100)+"%";
    rail.current.setAttribute("aria-valuenow",String(span>height?Math.round(scroll/(span-height)*100):0));
   }
   if(!showNumbers)return;
   const style=win.getComputedStyle(element);
   const lineHeight=parseFloat(style.lineHeight)||Math.max(1,parseFloat(style.fontSize)*1.55)||18;
   const padding=parseFloat(style.paddingTop)+element.clientTop;
   let top=(i:number)=>padding+i*lineHeight-scroll;
   const probe=mode==="edit"?mirror.current:code.current;
   if(wrap&&probe){
    if(mode==="edit")probe.style.inlineSize=element.clientWidth+"px";
    const nodes:Array<{text:Text;start:number}>=[];
    const walk=element.ownerDocument.createTreeWalker(probe,4); // SHOW_TEXT
    let total=0;
    for(let node=walk.nextNode();node;node=walk.nextNode()){
     const text=node as Text;if(text.length){nodes.push({text,start:total});total+=text.length;}
    }
    if(total){
     const origin=element.getBoundingClientRect().top;
     const range=element.ownerDocument.createRange(), shift=mode==="edit"?element.clientTop-scroll:0;
     top=(i:number)=>{
      const start=Math.min(offsets[i]!,total-1);
      let low=0,high=nodes.length;
      while(low+1<high){const middle=(low+high)>>1;if(nodes[middle]!.start<=start)low=middle;else high=middle;}
      const row=nodes[low]!,local=start-row.start;
      range.setStart(row.text,local);range.setEnd(row.text,local+1);
      const rect=range.getBoundingClientRect();
      return rect.top-origin+shift+(rect.height-lineHeight)/2+(offsets[i]!>=total?lineHeight:0);
     };
    }
   }
   let lo=0,hi=offsets.length;
   while(lo<hi){const m=(lo+hi)>>1;if(top(m)+lineHeight<0)lo=m+1;else hi=m;}
   const next:GutterRow[]=[];
   for(let i=lo;i<offsets.length&&next.length<MAX_VISIBLE_NUMBERS;i++){
    const y=top(i);
    if(y>height)break;
    next.push({line:i+1,top:Math.round(y*10)/10,lineHeight});
   }
   const signature=JSON.stringify(next);
   if(signature!==lastRows.current){lastRows.current=signature;setGutter(next);}
  };
  const schedule=()=>{if(!frame)frame=win.requestAnimationFrame(update);};
  schedule();
  const observer=typeof ResizeObserver==="undefined"?null:new ResizeObserver(schedule);
  observer?.observe(element);
  element.addEventListener("scroll",schedule,{passive:true});
  const track=rail.current;
  const wheel=(e:WheelEvent)=>{
   if(element.scrollHeight<=element.clientHeight)return;
   e.preventDefault();
   element.scrollTop+=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?element.clientHeight:1);
  };
  track?.addEventListener("wheel",wheel,{passive:false});
  return ()=>{
   element.removeEventListener("scroll",schedule);track?.removeEventListener("wheel",wheel);
   observer?.disconnect();if(frame)win.cancelAnimationFrame(frame);
  };
 },[aids,minimap,mode,offsets,showNumbers,tokens,wrap]);

 function jump(clientY:number){
  const target=scrollElement(),track=rail.current?.getBoundingClientRect();
  if(target&&track&&track.height){
   target.scrollTop=clampUnit((clientY-track.top)/track.height)*Math.max(0,target.scrollHeight-target.clientHeight);
  }
 }
 async function copy(){
  const attempt=++version.current;
  try {
   if(!navigator.clipboard?.writeText)throw new Error("Clipboard unavailable");
   await navigator.clipboard.writeText(value);
   if(attempt===version.current)setStatus("Copied");
  }catch{
   if(attempt!==version.current)return;
   const field=editor.current;
   if(field){field.focus();field.select();}
   else if(code.current){
    code.current.parentElement?.focus();
    const doc=code.current.ownerDocument,selection=doc.getSelection(),range=doc.createRange();
    range.selectNodeContents(code.current);selection?.removeAllRanges();selection?.addRange(range);
   }
   setStatus("Clipboard unavailable. Press Ctrl+C or Command+C to copy.");
  }
 }
 const text=mode==="edit"?
   <textarea className="di-code-view-text" ref={editor} aria-label={label+" editor"} value={value} onChange={e=>onChange?.(e.currentTarget.value)}
    rows={rows} wrap={wrap?"soft":"off"} readOnly={!onChange} spellCheck={false} autoComplete="off" autoCapitalize="off"/>:
   <pre className="di-code-view-text" ref={viewer} aria-label={label+" text"} tabIndex={0}><code ref={code}>{tokens?tokens.map(({kind,text},i)=>kind?<span key={i} className="di-code-token" data-token={kind}>{text}</span>:text):value}</code></pre>;
 return <section className={["di-code-view",className].filter(Boolean).join(" ")} aria-label={label} style={palette} data-mode={mode} data-wrap={wrap}>
  <div className="di-code-view-header">
   <span className="di-code-view-label">{label}</span>
   {language&&<span className="di-code-view-language">{language}</span>}
   {showCopy&&<button type="button" className="di-code-view-copy" onClick={copy} aria-label={"Copy "+label}>Copy</button>}
  </div>
  {aids?<div className="di-code-view-body" style={{"--di-code-view-rows":Math.max(1,rows),"--di-code-view-gutter-digits":String(offsets.length).length} as CSSProperties}>
   {showNumbers&&<div className="di-code-view-gutter" aria-hidden="true">{gutter.map(row=><span key={row.line} style={{top:row.top,lineHeight:row.lineHeight+"px"}}>{row.line}</span>)}</div>}
   <div className="di-code-view-editor-frame">{text}{showNumbers&&wrap&&mode==="edit"&&
    <div ref={mirror} className="di-code-view-mirror" aria-hidden="true">{measuredSource+"\u200b"}</div>}</div>
   {minimap&&<div ref={rail} className="di-code-view-minimap" role="slider" tabIndex={0} aria-label={label+" scroll position"}
    aria-orientation="vertical" aria-valuemin={0} aria-valuemax={100} aria-valuenow={0}
    onPointerDown={e=>{if(e.button!==0)return;e.preventDefault();e.currentTarget.focus();e.currentTarget.setPointerCapture(e.pointerId);drag.current=e.pointerId;jump(e.clientY);}}
    onPointerMove={e=>{if(drag.current===e.pointerId)jump(e.clientY);}}
    onLostPointerCapture={()=>{drag.current=null;}}
    onKeyDown={e=>{
     const el=scrollElement();if(!el)return;
     const next=e.key==="Home"?0:e.key==="End"?el.scrollHeight:
      e.key==="ArrowUp"||e.key==="ArrowLeft"?el.scrollTop-32:e.key==="ArrowDown"||e.key==="ArrowRight"?el.scrollTop+32:
      e.key==="PageUp"?el.scrollTop-el.clientHeight:e.key==="PageDown"?el.scrollTop+el.clientHeight:null;
     if(next!==null){e.preventDefault();el.scrollTop=next;}
    }}>
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d={outline}/></svg><span ref={marker} aria-hidden="true" />
   </div>}
  </div>:text}
  {lineNumbers&&!showNumbers&&<small className="di-code-view-language">Turn off wrapping to show line numbers for this large document.</small>}
  {showCopy&&<div className="di-code-view-status" role="status" aria-live="polite">{status}</div>}
 </section>;
}
