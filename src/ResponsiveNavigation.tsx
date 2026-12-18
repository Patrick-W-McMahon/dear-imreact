import React, {useEffect,useId,useRef,useState} from "react";

export interface ResponsiveNavigationItem {
  id: string;
  label: string;
  href: string;
  icon?: React.ReactNode;
}
export interface ResponsiveNavigationProps {
  items: readonly ResponsiveNavigationItem[];
  activeId?: string;
  appName: string;
  children: React.ReactNode;
  collapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  onNavigate?: (item: ResponsiveNavigationItem, event: React.MouseEvent<HTMLAnchorElement>) => void;
  /** Container widths at which the phone and tablet layouts begin to expand. */
  phoneBreakpoint?: number;
  tabletBreakpoint?: number;
  navigationLabel?: string;
  mainLabel?: string;
}

function threshold(value: number, fallback: number) {
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

/** One app-owned menu, adapted to the width of its own container. */
export function ResponsiveNavigation({
  items,activeId,appName,children,collapsed,onCollapsedChange,onNavigate,
  phoneBreakpoint=600,tabletBreakpoint=960,navigationLabel="Main navigation",mainLabel="Workspace content",
}: ResponsiveNavigationProps) {
  const shell=useRef<HTMLDivElement>(null);
  const trigger=useRef<HTMLButtonElement>(null);
  const navigation=useRef<HTMLElement>(null);
  const navId=useId();
  const [width,setWidth]=useState<number|null>(null);
  const [preference,setPreference]=useState<boolean>();
  const [open,setOpen]=useState(false);
  const phone=threshold(phoneBreakpoint,600);
  const tablet=Math.max(phone,threshold(tabletBreakpoint,960));
  const mode=width!=null&&width<phone?"phone":width!=null&&width<tablet?"tablet":"desktop";
  const rail=mode!=="phone"&&(collapsed??preference??(mode==="tablet"));
  useEffect(()=>{
    const element=shell.current;
    if(!element)return;
    const measure=()=>setWidth(element.clientWidth);
    measure();
    if(typeof ResizeObserver!=="undefined"){
      const observer=new ResizeObserver(measure);
      observer.observe(element);
      return ()=>observer.disconnect();
    }
    window.addEventListener("resize",measure);
    return ()=>window.removeEventListener("resize",measure);
  },[]);
  useEffect(()=>{if(mode!=="phone")setOpen(false)},[mode]);
  useEffect(()=>{
    if(mode==="phone"&&open)navigation.current?.querySelector("a")?.focus();
  },[mode,open]);

  const close=()=>{
    setOpen(false);
    trigger.current?.focus();
  };
  const toggle=()=>{
    if(mode==="phone"){if(open)close();else setOpen(true);return}
    if(collapsed===undefined)setPreference(!rail);
    onCollapsedChange?.(!rail);
  };
  const control=mode==="phone"?(open?"Close navigation":"Open navigation"):(rail?"Expand navigation":"Collapse navigation");

  return <div ref={shell} className="di-responsive-nav" data-layout={mode} data-rail={rail?"true":"false"}
    onKeyDown={event=>{
      if(mode==="phone"&&open&&event.key==="Escape"){event.stopPropagation();event.preventDefault();close();}
    }}
    onBlur={event=>{
      if(mode==="phone"&&open&&event.relatedTarget instanceof Node&&
        !navigation.current?.contains(event.relatedTarget)&&event.relatedTarget!==trigger.current) setOpen(false);
    }}>
    <div className="di-responsive-nav-header">
      <button ref={trigger} type="button" onClick={toggle} aria-label={control} aria-controls={navId}
        aria-expanded={mode==="phone"?open:!rail} title={control}><span aria-hidden="true">{"\u2630"}</span></button>
      <span className="di-responsive-nav-title" title={appName}>{appName}</span>
    </div>
    <nav ref={navigation} id={navId} aria-label={navigationLabel} hidden={mode==="phone"&&!open}>
      <ul>{items.map(item=><li key={item.id}><a href={item.href} title={rail?item.label:undefined}
        aria-current={activeId===item.id?"page":undefined}
        onClick={event=>{
          onNavigate?.(item,event);
          if(mode==="phone"&&!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey&&event.button===0)close();
        }}>
        <span className="di-responsive-nav-icon" aria-hidden="true">{item.icon??Array.from(item.label.trim())[0]??"?"}</span>
        <span className="di-responsive-nav-label">{item.label}</span>
      </a></li>)}</ul>
    </nav>
    <section className="di-responsive-nav-content" aria-label={mainLabel}
      onPointerDown={()=>{if(mode==="phone"&&open)setOpen(false)}}>{children}</section>
  </div>;
}
