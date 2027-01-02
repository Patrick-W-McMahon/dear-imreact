
import React,{useEffect,useLayoutEffect,useId,useRef,useState,useImperativeHandle,type ReactNode,type Ref} from "react";

export type PickerValue=string|number;
export interface PickerItem<T extends PickerValue> {
 value:T; label:string; description?:string; note?:string; disabled?:boolean; searchText?:string;
 preview?:ReactNode; actions?:ReactNode;
}
export interface PickerSection<T extends PickerValue> {id:string;label?:string;items:readonly PickerItem<T>[];empty?:ReactNode;}
export interface ItemPickerHandle {focusSelected():void;}
export interface ItemPickerPreviewContext { readonly motionAllowed:boolean }
export type ItemPickerSurface="trigger"|"tile"|"preview";
export interface ItemPickerRenderContext extends ItemPickerPreviewContext { readonly surface:ItemPickerSurface }
/** Shared decorative artwork for the closed trigger, item tiles and committed preview. */
export type ItemPickerRenderer<T extends PickerValue>=(item:PickerItem<T>,context:ItemPickerRenderContext)=>ReactNode;
/** Visual for a closed trigger owned by the application, using the same renderer as its picker. */
export function ItemPickerTriggerPreview<T extends PickerValue>({item,renderItem}:{item?:PickerItem<T>;renderItem?:ItemPickerRenderer<T>}) {
 const visual=item?(renderItem?.(item,{surface:"trigger",motionAllowed:false})??item.preview):null;
 return <span className="di-item-picker-trigger-visual" aria-hidden="true">{visual}</span>;
}
export interface ItemPickerContextAction<T extends PickerValue> {
 readonly id:string; readonly label:string; readonly disabled?:boolean;
 readonly onAction:(selected:PickerItem<T>|undefined)=>void;
}
export interface ItemPickerProps<T extends PickerValue> {
 value:T|null; label:string; sections:readonly PickerSection<T>[]; onPick:(next:T,item:PickerItem<T>)=>void;
 /** Show the loading state while retaining any items already available. */
 loading?:boolean;
 onPreviewChange?:(next:T|null)=>void; variant?:"cards"|"rows"; searchable?:boolean; disabled?:boolean; className?:string;
 /** Only the committed selection receives an active preview, never hovered or focused candidates. */
 renderSelectedPreview?:(item:PickerItem<T>,context:ItemPickerPreviewContext)=>ReactNode;
 /** Media-first cards display large artwork and a caption, rather than descriptive text. */
 presentation?:"standard"|"media";
 /** Render decorative tile artwork. Use motionAllowed to pause or unmount animated media. */
 renderItemPreview?:(item:PickerItem<T>,context:ItemPickerPreviewContext)=>ReactNode;
 /** Provide artwork for every surface. A surface-specific renderer takes precedence; returning nullish falls back to item.preview on triggers and tiles. */
 renderItem?:ItemPickerRenderer<T>;
 /** The caller owns each action, availability check, and any permission or I/O. */
 contextActions?:readonly ItemPickerContextAction<T>[];
 /** Opt into a committed preview beside a searchable, independently scrolling item list. */
 layout?:"stack"|"split";
 slots?:{before?:ReactNode;after?:ReactNode;empty?:ReactNode}; pickerRef?:Ref<ItemPickerHandle>;
}
const key=(x:PickerValue)=>typeof x+":"+String(x);
function selectedItem<T extends PickerValue>(value:T|null,sections:readonly PickerSection<T>[]) {
 return value===null?undefined:sections.flatMap(s=>s.items).find(item=>key(item.value)===key(value));
}
function usePreviewMotion(enabled:boolean){
 const [allowed,setAllowed]=useState(false);
 useEffect(()=>{
  if(!enabled||typeof window.matchMedia!=="function")return;
  const preference=window.matchMedia("(prefers-reduced-motion: reduce)");
  const sync=()=>setAllowed(!preference.matches&&!document.hidden);
  sync();preference.addEventListener?.("change",sync);
  document.addEventListener("visibilitychange",sync);
  return()=>{
   preference.removeEventListener?.("change",sync);
   document.removeEventListener("visibilitychange",sync);
  };
 },[enabled]);
 return enabled&&allowed;
}

function usePreviewVisibility<T extends HTMLElement>(enabled:boolean){
 const ref=useRef<T>(null),[visible,setVisible]=useState(false);
 useEffect(()=>{
  const node=ref.current;
  if(!enabled||!node||typeof IntersectionObserver!=="function")return;
  const observer=new IntersectionObserver(([entry])=>setVisible(!!entry?.isIntersecting&&entry.intersectionRatio>0));
  observer.observe(node);
  return()=>observer.disconnect();
 },[enabled]);
 return [ref,enabled&&visible] as const;
}

function PickerTilePreview<T extends PickerValue>({item,render,enabled,motion,media}:{
 item:PickerItem<T>;render:ItemPickerProps<T>["renderItemPreview"];enabled:boolean;motion:boolean;media:boolean;
}){
 const [ref,visible]=usePreviewVisibility<HTMLSpanElement>(enabled&&!!render);
 const preview=render?.(item,{motionAllowed:enabled&&motion&&visible})??item.preview;
 return <span ref={ref} aria-hidden="true" className="di-item-preview" data-empty={preview==null||undefined}>
  {preview??(media?<span className="di-item-preview-empty">—</span>:null)}
 </span>;
}

function PickerContext<T extends PickerValue>({selected,label,disabled,renderSelectedPreview,contextActions,reservePreview=false,pauseWhenHidden=false}:{
 selected:PickerItem<T>|undefined; label:string; disabled?:boolean; pauseWhenHidden?:boolean;
 renderSelectedPreview?:ItemPickerProps<T>["renderSelectedPreview"]; contextActions?:ItemPickerProps<T>["contextActions"]; reservePreview?:boolean;
}) {
 const [motion,setMotion]=useState(false);
 useEffect(()=>{
  if(!renderSelectedPreview||typeof window.matchMedia!=="function")return;
  const preference=window.matchMedia("(prefers-reduced-motion: reduce)");
  const sync=()=>setMotion(!preference.matches&&(!pauseWhenHidden||!document.hidden));
  sync();preference.addEventListener?.("change",sync);
  if(pauseWhenHidden)document.addEventListener("visibilitychange",sync);
  return()=>{
   preference.removeEventListener?.("change",sync);
   if(pauseWhenHidden)document.removeEventListener("visibilitychange",sync);
  };
 },[!!renderSelectedPreview,pauseWhenHidden]);
 const preview=selected&&renderSelectedPreview?.(selected,{motionAllowed:motion&&!disabled&&!selected.disabled});
 if(preview==null&&!contextActions?.length&&!reservePreview)return null;
 return <div className="di-item-picker-context">
  {(preview!=null||reservePreview)&&<div className="di-item-picker-selected-preview" role="group" aria-label={label+" selected preview"}>{preview!=null?<React.Fragment key={key(selected!.value)}>{preview}</React.Fragment>:<p className="di-item-empty" data-state="preview">{selected?"No preview available.":"Select an item to preview it."}</p>}</div>}
  {!!contextActions?.length&&<div className="di-item-picker-context-actions" role="group" aria-label={label+" actions"}>
   {contextActions.map(action=><button type="button" key={action.id} disabled={disabled||action.disabled}
     onClick={()=>{if(!disabled&&!action.disabled)action.onAction(selected);}}>{action.label}</button>)}
  </div>}
 </div>;
}
export interface ItemPickerPreviewVideoProps {
 readonly src:string; readonly label:string; readonly poster?:string;
 readonly motionAllowed:boolean; readonly loop?:boolean;
}
/** Optional muted, selected-only preview; the host supplies the media and any still image. */
export function ItemPickerPreviewVideo(props:ItemPickerPreviewVideoProps){
 return <PickerMediaFrame key={JSON.stringify([props.src,props.poster,props.motionAllowed])} {...props}/>;
}
function PickerMediaFrame({src,label,poster,motionAllowed,loop=true}:ItemPickerPreviewVideoProps){
 const ref=useRef<HTMLVideoElement>(null),[videoFailed,setVideoFailed]=useState(false),[posterFailed,setPosterFailed]=useState(false);
 const [ready,setReady]=useState(false);
 const active=motionAllowed&&!!src.trim()&&!videoFailed;
 const still=!!poster?.trim()&&!posterFailed;
 useEffect(()=>{const video=ref.current;return()=>video?.pause();},[active]);
 return <div className="di-item-picker-media-frame">
  {active?<video className="di-item-picker-preview-media" ref={ref} src={src} poster={still?poster:undefined}
    aria-label={label} muted autoPlay loop={loop} playsInline preload="metadata"
    onLoadedData={()=>setReady(true)} onError={()=>setVideoFailed(true)}/>
    :still?<img className="di-item-picker-preview-media" src={poster} alt={label} onError={()=>setPosterFailed(true)}/>
    :<span className="di-item-empty" data-state="preview">{label}: preview unavailable.</span>}
  {active&&!ready&&<span className="di-item-picker-media-status" role="status">Loading preview…</span>}
 </div>;
}
export function ItemPicker<T extends PickerValue>({value,label,sections,onPick,onPreviewChange,variant="cards",searchable=false,disabled=false,loading=false,className,slots,pickerRef,renderSelectedPreview:selectedRenderer,renderItem,contextActions,layout="stack",presentation="standard",renderItemPreview:tileRenderer}:ItemPickerProps<T>){
 const renderSelectedPreview=selectedRenderer??(renderItem?((item:PickerItem<T>,context:ItemPickerPreviewContext)=>renderItem(item,{...context,surface:"preview"})):undefined);
 const renderItemPreview=tileRenderer??(renderItem?((item:PickerItem<T>,context:ItemPickerPreviewContext)=>renderItem(item,{...context,surface:"tile"})):undefined);
 const id=useId();
 const media=presentation==="media"&&variant==="cards";
 const motion=usePreviewMotion(!!renderItemPreview&&!disabled);
 const [query,setQuery]=useState(""),[active,setActive]=useState<string|null>(null);
 const input=useRef<HTMLInputElement>(null),buttons=useRef(new Map<string,HTMLButtonElement>());
 const needle=(searchable?query:"").trim().toLocaleLowerCase();
 const seen=new Set<string>();
 const rows=sections.map(s=>({...s,items:s.items.filter(o=>{
  const id=key(o.value);if(seen.has(id))return false;seen.add(id);
  return !needle||[o.label,o.description,o.note,o.searchText].some(x=>x?.toLocaleLowerCase().includes(needle));
 })}));
 const visible=rows.flatMap(s=>s.items),enabled=disabled?[]:visible.filter(x=>!x.disabled);
 const selected=value===null?null:key(value);
 const roving=enabled.some(x=>key(x.value)===active)?active:enabled.some(x=>key(x.value)===selected)?selected:enabled.length?key(enabled[0].value):null;
 // Arrow navigation deliberately moves focus only; Enter/Space activates the actual button.
 const move=(from:string,event:React.KeyboardEvent<HTMLButtonElement>)=>{
  if(!enabled.length||event.altKey||event.metaKey||event.ctrlKey)return;
  const i=enabled.findIndex(o=>key(o.value)===from);
  const to=event.key==="Home"?0:event.key==="End"?enabled.length-1:["ArrowRight","ArrowDown"].includes(event.key)?(i+1)%enabled.length:["ArrowLeft","ArrowUp"].includes(event.key)?(i-1+enabled.length)%enabled.length:-1;
  if(to<0)return;event.preventDefault();const next=key(enabled[to].value);setActive(next);buttons.current.get(next)?.focus();
 };
 useImperativeHandle(pickerRef,()=>({focusSelected(){if(roving!==null)buttons.current.get(roving)?.focus();else input.current?.focus();}}),[roving]);
 useEffect(()=>()=>{onPreviewChange?.(null);},[onPreviewChange]);
 const context=(renderSelectedPreview||contextActions?.length)?<PickerContext selected={selectedItem(value,sections)} label={label} disabled={disabled}
    renderSelectedPreview={renderSelectedPreview} contextActions={contextActions} reservePreview={layout==="split"&&!!renderSelectedPreview} pauseWhenHidden={!selectedRenderer&&!!renderItem}/>:null;
 const changeQuery=(value:string)=>{setQuery(value);setActive(null);onPreviewChange?.(null);};
 const search=searchable&&<div className="di-item-search-shell">
  <input ref={input} type="search" aria-label={"Search "+label} placeholder="Search items" className="di-item-search"
   value={query} disabled={disabled} onChange={e=>changeQuery(e.currentTarget.value)}
   onKeyDown={e=>{
    if((e.key!=="ArrowDown"&&e.key!=="ArrowUp")||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||!enabled.length)return;
    e.preventDefault();const next=key(enabled[e.key==="ArrowDown"?0:enabled.length-1].value);
    setActive(next);buttons.current.get(next)?.focus();
   }}/>
  {query&&<button type="button" disabled={disabled} className="di-item-clear-search" aria-label={"Clear search for "+label}
    onClick={()=>{changeQuery("");input.current?.focus();}}>×</button>}
 </div>;
 const results=<>
  {loading&&<p className="di-item-empty" data-state="loading" role="status">{visible.length?"Refreshing items…":"Loading items…"}</p>}
  {!loading&&!visible.length&&(slots?.empty??<p role="status" className="di-item-empty" data-state={needle?"no-matches":"empty"}>
    {needle?"No matches. Try a different search.":"No items available."}</p>)}
  {rows.map((s,i)=>(s.items.length||(!needle&&!loading&&s.empty))&&<div key={s.id} role={s.label?"group":undefined} aria-labelledby={s.label?id+"-section-"+i:undefined} className="di-item-section">
   {s.label&&<div id={id+"-section-"+i} className="di-item-section-label">{s.label}</div>}
   <div className="di-item-list">{s.items.map(o=>{
    const k=key(o.value),isDisabled=disabled||!!o.disabled;
    return <div key={k} className="di-item-row">
     <button type="button" className="di-item-option" aria-pressed={k===selected} disabled={isDisabled} tabIndex={k===roving?0:-1}
      ref={n=>{if(n)buttons.current.set(k,n);else buttons.current.delete(k);}}
      onFocus={()=>{setActive(k);if(!isDisabled)onPreviewChange?.(o.value);}} onBlur={()=>onPreviewChange?.(null)}
      onPointerEnter={()=>{if(!isDisabled)onPreviewChange?.(o.value);}} onPointerLeave={()=>onPreviewChange?.(null)}
      onKeyDown={e=>move(k,e)} onClick={()=>{if(!isDisabled)onPick(o.value,o);}}>
      <PickerTilePreview item={o} render={renderItemPreview} enabled={!isDisabled} motion={motion} media={media}/>
      <span className="di-item-copy"><b>{o.label}</b>{!media&&o.description&&<small>{o.description}</small>}{!media&&o.note&&<small>{o.note}</small>}</span>
     </button>
     {!isDisabled&&o.actions!=null&&<div className="di-item-actions">{o.actions}</div>}
    </div>;
   })}</div>
   {!needle&&!s.items.length&&s.empty}
  </div>)}
 </>;
 return <section className={["di-item-picker",className].filter(Boolean).join(" ")} data-variant={variant} data-presentation={media?"media":undefined} data-layout={layout==="split"?layout:undefined} aria-label={label}>
  {slots?.before}
  {layout==="split"?<div className="di-item-picker-split">
   {(renderSelectedPreview||contextActions?.length)?<div className="di-item-picker-split-preview">
    {context}
   </div>:null}
   <div className="di-item-picker-split-browser">
    {search}
    <div className="di-item-picker-split-results">{results}</div>
   </div>
  </div>:<>{context}{search}{results}</>}
  {slots?.after}
 </section>;
}


/** A controlled trigger and floating presentation of the same ItemPicker. */
export interface FloatingItemPickerProps<T extends PickerValue> extends Omit<ItemPickerProps<T>,"pickerRef"> {
 placeholder?:string;
 /** Optional trigger artwork; in media presentation, defaults to renderItemPreview. */
 renderTriggerPreview?:(item:PickerItem<T>,context:ItemPickerPreviewContext)=>ReactNode;
 /** Use a square visual trigger with an accessible name. Falls back to the standard trigger when no selected artwork is available. */
 triggerAppearance?:"card"|"square";
 /** Keep a picker open during selection; an explicit close button appears when false. */
 closeOnSelect?:boolean;
}
export function FloatingItemPicker<T extends PickerValue>({placeholder="Choose an item",renderSelectedPreview:selectedRenderer,renderTriggerPreview,renderItem,triggerAppearance="card",contextActions,closeOnSelect=true,...props}:FloatingItemPickerProps<T>){
 const sharedSelected=renderItem?((item:PickerItem<T>,context:ItemPickerPreviewContext)=>renderItem(item,{...context,surface:"preview"})):undefined;
 const renderSelectedPreview=selectedRenderer??sharedSelected;
 const {value,label,sections,disabled,onPick}=props;
 const selected=selectedItem(value,sections);
 const media=props.presentation==="media";
 const [open,setOpen]=useState(false);
 const sharedTrigger=renderTriggerPreview?undefined:renderItem;
 const watchTrigger=media||!!sharedTrigger;
 const [artRef,artVisible]=usePreviewVisibility<HTMLSpanElement>(watchTrigger&&!!(renderTriggerPreview||renderItem||props.renderItemPreview)&&!!selected);
 const motion=usePreviewMotion(!!(renderTriggerPreview||renderItem||(media&&props.renderItemPreview))&&!disabled);
 const triggerContext={motionAllowed:motion&&!selected?.disabled&&(!watchTrigger||artVisible&&!open)};
 const artwork=selected&&((sharedTrigger?sharedTrigger(selected,{...triggerContext,surface:"trigger"}):
  (renderTriggerPreview??(media?props.renderItemPreview:undefined))?.(selected,triggerContext))??selected.preview);
 const square=triggerAppearance==="square"&&artwork!=null;
 const hasArtwork=media||artwork!=null||sections.some(section=>section.items.some(item=>!item.disabled&&item.preview!=null));
 const id=useId(),trigger=useRef<HTMLButtonElement>(null),panel=useRef<HTMLDivElement>(null),picker=useRef<ItemPickerHandle>(null);
 const acceptsPick=useRef(false),restoreFocus=useRef(false);
 const pickedThisTurn=useRef(new Set<string>());
 const split=props.layout==="split";
 const openPanel=()=>{acceptsPick.current=true;pickedThisTurn.current=new Set();setOpen(true);};
 const close=(restore:boolean)=>{
  acceptsPick.current=false;
  restoreFocus.current=restore;
  setOpen(false);
 };
 useLayoutEffect(()=>{
  const popup=panel.current,anchor=trigger.current;
  if(!open||!popup||!anchor||disabled)return;
  // Keep the panel in the top layer while retaining inherited app theme tokens.
  const supported=typeof popup.showPopover==="function";
  if(supported){popup.setAttribute("popover","manual");popup.showPopover();}
  const place=()=>{
   const r=anchor.getBoundingClientRect(),margin=8,gap=6,vw=document.documentElement.clientWidth,vh=window.innerHeight;
   const width=Math.max(0,Math.min(Math.max(r.width,split?720:media?640:320),vw-margin*2));
   const spaceBelow=Math.max(0,vh-r.bottom-gap-margin),spaceAbove=Math.max(0,r.top-gap-margin);
   const below=spaceBelow>=Math.min(280,spaceAbove);
   const leading=getComputedStyle(anchor).direction==="rtl"?r.right-width:r.left;
   popup.style.width=width+"px";
   popup.style.left=Math.max(margin,Math.min(leading,vw-width-margin))+"px";
   popup.style.maxHeight=(below?spaceBelow:spaceAbove)+"px";
   popup.style.top=below?r.bottom+gap+"px":"auto";
   popup.style.bottom=below?"auto":vh-r.top+gap+"px";
  };
  place();
  popup.focus({preventScroll:true});
  picker.current?.focusSelected();
  const dismissPointer=(e:PointerEvent)=>{
   if(!e.composedPath().includes(anchor)&&!e.composedPath().includes(popup))close(false);
  };
  const dismissFocus=(e:FocusEvent)=>{
   if(closeOnSelect&&!e.composedPath().includes(anchor)&&!e.composedPath().includes(popup))close(false);
  };
  document.addEventListener("pointerdown",dismissPointer,true);
  document.addEventListener("focusin",dismissFocus,true);
  window.addEventListener("resize",place);
  window.addEventListener("scroll",place,true);
  const observer=typeof ResizeObserver==="function"?new ResizeObserver(place):null;observer?.observe(anchor);
  return ()=>{
   if(supported&&popup.matches(":popover-open"))popup.hidePopover();
   document.removeEventListener("pointerdown",dismissPointer,true);
   document.removeEventListener("focusin",dismissFocus,true);
   window.removeEventListener("resize",place);
   window.removeEventListener("scroll",place,true);
   observer?.disconnect();
  };
 },[open,disabled,split,media,closeOnSelect]);
 useLayoutEffect(()=>{
  if(!open&&restoreFocus.current){
   restoreFocus.current=false;
   trigger.current?.focus({preventScroll:true});
  }
 },[open]);
 useEffect(()=>{if(disabled)close(false);},[disabled]);
 return <div className="di-floating-picker" data-presentation={media?"media":undefined}>
  {media&&<span className="di-floating-picker-label">{label}</span>}
  <button ref={trigger} type="button" className="di-floating-picker-trigger" data-appearance={square?"square":undefined} disabled={disabled}
    aria-haspopup="dialog" aria-expanded={open&&!disabled} aria-controls={open&&!disabled?id:undefined}
    aria-label={label+": "+(selected?.label??placeholder)}
    onClick={()=>open?close(true):openPanel()}
    onKeyDown={e=>{if(e.key==="ArrowDown"&&!open){e.preventDefault();openPanel();}else if(e.key==="Escape"&&open){e.preventDefault();e.stopPropagation();close(true);}}}>
    {hasArtwork&&<span ref={artRef} className="di-floating-picker-art" data-empty={artwork==null||undefined} aria-hidden="true">{sharedTrigger&&artwork!=null?<span className="di-item-picker-trigger-visual">{artwork}</span>:(artwork??(media?<span className="di-item-preview-empty">—</span>:null))}</span>}
    {!square&&<span className="di-floating-picker-copy">{!media&&<small>{label}</small>}<strong>{selected?.label??placeholder}</strong>
    {!media&&selected?.description&&<span>{selected.description}</span>}</span>}<span aria-hidden="true" className="di-floating-picker-caret">⌄</span>
  </button>
  {!split&&(renderSelectedPreview||contextActions?.length)?<PickerContext selected={selected} label={label} disabled={disabled}
    renderSelectedPreview={renderSelectedPreview} contextActions={contextActions} pauseWhenHidden={!selectedRenderer&&!!renderItem}/>:null}
  {open&&!disabled&&<div ref={panel} id={id} role="dialog" aria-label={label} tabIndex={-1}
    className="di-floating-picker-panel" onKeyDown={e=>{
     if(e.key==="Escape"){e.preventDefault();e.stopPropagation();close(true);}
     if(e.key==="Tab"&&e.shiftKey&&e.target===e.currentTarget){e.preventDefault();close(true);}
    }}>
    {!closeOnSelect&&<div className="di-floating-picker-dismiss"><button type="button" aria-label={"Close "+label} title={"Close "+label} onClick={()=>close(true)}>&times;</button></div>}
    <ItemPicker {...props} renderItem={split?renderItem:undefined}
     renderItemPreview={!split&&!props.renderItemPreview&&renderItem?((item,context)=>renderItem(item,{...context,surface:"tile"})):props.renderItemPreview}
     renderSelectedPreview={split?selectedRenderer:undefined} contextActions={split?contextActions:undefined} pickerRef={picker} onPick={(next,item)=>{
     if(!acceptsPick.current)return;
     if(closeOnSelect)close(true);
     else {
      const pending=pickedThisTurn.current,id=key(next);
      if(pending.has(id))return;
      pending.add(id);queueMicrotask(()=>pending.delete(id));
     }
     onPick(next,item);
    }}/>
  </div>}
 </div>;
}
