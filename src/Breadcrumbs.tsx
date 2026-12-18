import {useEffect,useRef,type KeyboardEvent,type MouseEvent,type ReactNode} from "react";

export interface BreadcrumbItem {
  id:string;
  label:string;
  href?:string;
}

export interface BreadcrumbsProps {
  items:readonly BreadcrumbItem[];
  label?:string;
  /** Maximum visible slots (including overflow). Default 5, minimum 3. */
  maxVisible?:number;
  /** A decorative separator; chevron by default. */
  separator?:ReactNode;
  /** Called for a native link; a router may preventDefault for its own navigation. */
  onNavigate?:(item:BreadcrumbItem,event:MouseEvent<HTMLAnchorElement>)=>void;
}

export function Breadcrumbs({items,label="Breadcrumb",maxVisible=5,separator="›",onNavigate}:BreadcrumbsProps){
  const disclosure=useRef<HTMLDetailsElement>(null);
  const summary=useRef<HTMLElement>(null);
  const limit=Number.isFinite(maxVisible)?Math.max(3,Math.floor(maxVisible)):5;
  const folded=items.length>limit;
  const hidden=folded?items.slice(1,items.length-limit+2):[];
  const tail=folded?items.slice(items.length-limit+2):items;
  useEffect(()=>{
    if(!folded)return;
    const closeOutside=(event:PointerEvent)=>{
      const node=disclosure.current;
      if(node?.open&&event.target instanceof Node&&!node.contains(event.target))node.open=false;
    };
    document.addEventListener("pointerdown",closeOutside);
    return ()=>document.removeEventListener("pointerdown",closeOutside);
  },[folded]);
  if(!items.length)return null;
  const current=items[items.length-1];
  function escape(event:KeyboardEvent<HTMLDetailsElement>){
    if(event.key!=="Escape"||!event.currentTarget.open)return;
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.open=false;
    summary.current?.focus();
  }
  function entry(item:BreadcrumbItem,inOverflow=false){
    if(item===current)return <span aria-current="page">{item.label}</span>;
    return item.href?<a href={item.href} onClick={event=>{
      onNavigate?.(item,event);
      if(inOverflow&&event.button===0&&!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey){
        if(disclosure.current)disclosure.current.open=false;
        if(event.defaultPrevented&&document.activeElement===event.currentTarget)summary.current?.focus();
      }
    }}>{item.label}</a>:<span>{item.label}</span>;
  }
  const divider=<span aria-hidden="true" className="di-breadcrumb-separator">{separator}</span>;
  return <nav className="di-breadcrumbs" aria-label={label}><ol className="di-breadcrumb-list">
    {folded&&<li key={items[0].id}>{entry(items[0])}</li>}
    {folded&&<li className="di-breadcrumb-fold">
      {divider}
      <details ref={disclosure} onKeyDown={escape}>
        <summary ref={summary} aria-label={`Show ${hidden.length} hidden breadcrumbs`}>…</summary>
        <ol aria-label="Hidden breadcrumbs">{hidden.map(item=><li key={item.id}>{entry(item,true)}</li>)}</ol>
      </details>
    </li>}
    {tail.map((item,index)=><li key={item.id}>{(folded||index>0)&&divider}{entry(item)}</li>)}
  </ol></nav>;
}
