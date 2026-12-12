
import React,{useEffect,useId,useRef,useState,useImperativeHandle,type ReactNode,type Ref} from "react";

export type PickerValue=string|number;
export interface PickerItem<T extends PickerValue> {
 value:T; label:string; description?:string; note?:string; disabled?:boolean; searchText?:string;
 preview?:ReactNode; actions?:ReactNode;
}
export interface PickerSection<T extends PickerValue> {id:string;label?:string;items:readonly PickerItem<T>[];empty?:ReactNode;}
export interface ItemPickerHandle {focusSelected():void;}
export interface ItemPickerProps<T extends PickerValue> {
 value:T|null; label:string; sections:readonly PickerSection<T>[]; onPick:(next:T,item:PickerItem<T>)=>void;
 onPreviewChange?:(next:T|null)=>void; variant?:"cards"|"rows"; searchable?:boolean; disabled?:boolean; className?:string;
 slots?:{before?:ReactNode;after?:ReactNode;empty?:ReactNode}; pickerRef?:Ref<ItemPickerHandle>;
}
const key=(x:PickerValue)=>typeof x+":"+String(x);
export function ItemPicker<T extends PickerValue>({value,label,sections,onPick,onPreviewChange,variant="cards",searchable=false,disabled=false,className,slots,pickerRef}:ItemPickerProps<T>){
 const id=useId();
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
 return <section className={["di-item-picker",className].filter(Boolean).join(" ")} data-variant={variant} aria-label={label}>
  {slots?.before}
  {searchable&&<input ref={input} type="search" aria-label={"Search "+label} className="di-item-search" value={query} disabled={disabled} onChange={e=>{setQuery(e.currentTarget.value);setActive(null);onPreviewChange?.(null);}} />}
  {!visible.length&&(slots?.empty??<p role="status" className="di-item-empty">{needle?"No matching items.":"No items available."}</p>)}
  {rows.map((s,i)=><div key={s.id} role={s.label?"group":undefined} aria-labelledby={s.label?id+"-section-"+i:undefined} className="di-item-section">
   {s.label&&<div id={id+"-section-"+i} className="di-item-section-label">{s.label}</div>}
   <div className="di-item-list">{s.items.map(o=>{
    const k=key(o.value),isDisabled=disabled||!!o.disabled;
    return <div key={k} className="di-item-row">
     <button type="button" className="di-item-option" aria-pressed={k===selected} disabled={isDisabled} tabIndex={k===roving?0:-1}
      ref={n=>{if(n)buttons.current.set(k,n);else buttons.current.delete(k);}}
      onFocus={()=>{setActive(k);if(!isDisabled)onPreviewChange?.(o.value);}} onBlur={()=>onPreviewChange?.(null)}
      onPointerEnter={()=>{if(!isDisabled)onPreviewChange?.(o.value);}} onPointerLeave={()=>onPreviewChange?.(null)}
      onKeyDown={e=>move(k,e)} onClick={()=>{if(!isDisabled)onPick(o.value,o);}}>
      {o.preview!=null&&<span aria-hidden="true" className="di-item-preview">{o.preview}</span>}
      <span className="di-item-copy"><b>{o.label}</b>{o.description&&<small>{o.description}</small>}{o.note&&<small>{o.note}</small>}</span>
     </button>
     {!isDisabled&&o.actions!=null&&<div className="di-item-actions">{o.actions}</div>}
    </div>;
   })}</div>
   {!needle&&!s.items.length&&s.empty}
  </div>)}
  {slots?.after}
 </section>;
}

