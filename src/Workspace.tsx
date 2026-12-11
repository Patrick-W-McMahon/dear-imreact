import * as React from "react";
import {closeTab, findStack, moveStack, moveTab, reorderTab, resizeSplit, selectTab, type Edge, type Layout, type Split, type Stack} from "./layout.js";

/** Optional design tokens. CSS variables can also be overridden by a class. */
export type WorkspaceTheme = Partial<Record<
  "background"|"surface"|"text"|"muted"|"accent"|"border"|"drop"|
  "fontFamily"|"fontSize"|"headerHeight"|"tabPadding"|"tabRadius"|"dividerSize"|"contentPadding"|"previewRadius",
  string
>>;
const tokenNames = {
  background:"bg",surface:"surface",text:"text",muted:"muted",accent:"accent",border:"border",drop:"drop",
  fontFamily:"font-family",fontSize:"font-size",headerHeight:"header-height",tabPadding:"tab-padding",tabRadius:"tab-radius",
  dividerSize:"divider-size",contentPadding:"content-padding",previewRadius:"preview-radius"
} as const;
export const lightTheme: WorkspaceTheme = {
  background:"#f8fbff",surface:"#e3edfa",text:"#192940",muted:"#394e68",accent:"#1e62b4",
  border:"#9eb2ce",drop:"#2872bb42"
};

export interface WorkspaceProps {
  layout: Layout;
  onLayoutChange: (layout: Layout) => void;
  panels: Readonly<Record<string,{title:string;content:React.ReactNode;closable?:boolean}>>;
  /** Default for tabs without a per-panel closable override. */
  closableTabs?:boolean;
  /** Optional diagonal cut on the logical leading or trailing tab edge. */
  tabShape?: "cut-start" | "cut-end";
  className?: string;
  theme?: WorkspaceTheme;
}
type Point = {x:number;y:number};
type Target = {stack:string;edge:Edge;anchor?:string;after?:boolean};
type Drag = {pointer:number;source:string;tab?:string;label:string;start:Point;last:Point;started:boolean};
const edgeAt=(box:DOMRect,p:Point):Edge=>{
  const x=(p.x-box.left)/Math.max(box.width,1), y=(p.y-box.top)/Math.max(box.height,1);
  const edge=Math.min(x,1-x,y,1-y);
  return edge >= .23 ? "center" : edge === x ? "left" : edge === 1-x ? "right" : edge === y ? "top" : "bottom";
};
export function Workspace({layout,onLayoutChange,panels,className,theme,tabShape,closableTabs=false}:WorkspaceProps) {
  const styles = Object.fromEntries(Object.entries(theme??{}).map(([key,value])=>
    ["--di-"+tokenNames[key as keyof WorkspaceTheme],value])) as React.CSSProperties;
  const scope=React.useId();
  const root=React.useRef<HTMLDivElement>(null);
  const ghost=React.useRef<HTMLDivElement>(null);
  const drag=React.useRef<Drag|null>(null);
  const frame=React.useRef<number|null>(null);
  const skipClick=React.useRef(false);
  const counter=React.useRef(0);
  const [target,setTarget]=React.useState<Target|null>(null);
  const [announcement,say]=React.useState("");
  const current=React.useRef({layout,onLayoutChange});
  current.current={layout,onLayoutChange};

  function getTarget(point:Point):Target|null {
    const workspace=root.current;
    if (!workspace) return null;
    const hit=workspace.ownerDocument.elementFromPoint(point.x,point.y);
    const element=hit?.closest<HTMLElement>("[data-dock-stack]");
    if (!element || element.closest("[data-dear-workspace]")!==workspace || !element.dataset.dockStack) return null;
    const tab=hit?.closest<HTMLElement>("[data-di-tab]");
    if(drag.current?.tab!==undefined&&tab?.dataset.diTab){
      const box=tab.getBoundingClientRect();
      const rtl=getComputedStyle(tab).direction==="rtl";
      const after=rtl?point.x<box.left+box.width/2:point.x>=box.left+box.width/2;
      return {stack:element.dataset.dockStack,edge:"center",anchor:tab.dataset.diTab,after};
    }
    return {stack:element.dataset.dockStack,edge:edgeAt(element.getBoundingClientRect(),point)};
  }
  function cancel() {
    drag.current=null;
    if (frame.current!==null) {cancelAnimationFrame(frame.current);frame.current=null;}
    if(ghost.current) ghost.current.hidden=true;
    setTarget(null);
  }
  React.useEffect(()=>{
    function escape(event:KeyboardEvent) {if (event.key==="Escape"&&drag.current) cancel();}
    const doc=root.current?.ownerDocument;
    doc?.addEventListener("keydown",escape);
    return ()=>{
      doc?.removeEventListener("keydown",escape);
      if (frame.current!==null) cancelAnimationFrame(frame.current);
    };
  },[]);
  function onMove(e:React.PointerEvent<HTMLDivElement>) {
    const job=drag.current;
    if (!job || job.pointer!==e.pointerId) return;
    const last={x:e.clientX,y:e.clientY};
    job.last=last;
    if (!job.started && Math.hypot(last.x-job.start.x,last.y-job.start.y)<4) return;
    job.started=true;
    skipClick.current=true;
    if (frame.current===null) frame.current=requestAnimationFrame(()=>{
      frame.current=null;
      const active=drag.current;
      if (active && ghost.current) {
        ghost.current.textContent=active.label;
        ghost.current.style.transform=`translate3d(${active.last.x+15}px,${active.last.y+15}px,0)`;
        ghost.current.hidden=false;
      }
      const hit=active ? getTarget(active.last):null;
      const next=hit && !(active?.tab===undefined && active?.source===hit.stack) ? hit:null;
      setTarget(old=>old?.stack===next?.stack && old?.edge===next?.edge && old?.anchor===next?.anchor && old?.after===next?.after ? old:next);
    });
  }
  function onDrop(e:React.PointerEvent<HTMLDivElement>) {
    const job=drag.current;
    if (!job||job.pointer!==e.pointerId) return;
    const next=job.started ? getTarget({x:e.clientX,y:e.clientY}):null;
    if (next) {
      const {layout:latest,onLayoutChange:apply}=current.current;
      const newId=scope+"-panel-"+(++counter.current);
      let updated=latest;
      if(job.tab===undefined) updated=moveStack(latest,job.source,next.stack,next.edge,newId+":split");
      else if(next.anchor){
        const joined=job.source===next.stack?latest:moveTab(latest,job.source,job.tab,next.stack,"center",newId);
        if(joined!==latest||job.source===next.stack)updated=reorderTab(joined,next.stack,job.tab,next.anchor,next.after);
      }else updated=moveTab(latest,job.source,job.tab,next.stack,next.edge,newId);
      if (updated!==latest) {apply(updated);say(job.label+(next.anchor?" tab moved":" docked "+next.edge));}
    }
    cancel();
  }
  function begin(e:React.PointerEvent<HTMLElement>,node:Stack,tab?:string) {
    if(e.button!==0||!e.isPrimary)return;
    e.stopPropagation();
    skipClick.current=false;
    const start={x:e.clientX,y:e.clientY};
    const label=tab===undefined ? "Panel · "+(panels[node.active]?.title??node.active) : (panels[tab]?.title??tab);
    drag.current={pointer:e.pointerId,source:node.id,tab,label,start,last:start,started:false};
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function dismiss(group:string,tab:string){
    if(!(panels[tab]?.closable??closableTabs))return;
    const next=closeTab(current.current.layout,group,tab);
    if(next===current.current.layout)return;
    current.current.onLayoutChange(next);
    say((panels[tab]?.title??tab)+" closed");
    const currentStack=findStack(next,group);
    requestAnimationFrame(()=>{
      const workspace=root.current;
      const active=currentStack?.active;
      if(active) workspace?.ownerDocument.getElementById(scope+"-tab-"+encodeURIComponent(active))?.focus();
      else (workspace?.querySelector<HTMLElement>("[role=tab][aria-selected=true]")??workspace)?.focus();
    });
  }
  function renderStack(node:Stack) {
    return <section className="di-stack" data-dock-stack={node.id}>
      <header className="di-header" onPointerDown={e=>begin(e,node)}
        onLostPointerCapture={()=>{if(drag.current?.source===node.id)cancel();}}>
        <div className="di-tabs" role="tablist" aria-label="Docked panels">
        {node.tabs.map((id,index)=>{
          const tabId=scope+"-tab-"+encodeURIComponent(id), panelId=tabId+"-panel";
          const closable=panels[id]?.closable??closableTabs;
          const mark=target?.stack===node.id&&target.anchor===id?(target.after?"after":"before"):undefined;
          return <span className="di-tab-item" key={id} role="presentation" data-di-tab={id} data-shape={tabShape} data-insert={mark} data-selected={id===node.active}>
          {tabShape && <span className="di-tab-skin" aria-hidden="true"/>}
          <button id={tabId} type="button" role="tab" aria-controls={panelId}
            aria-selected={id===node.active} tabIndex={id===node.active?0:-1}
            onClick={e=>{if (!skipClick.current || e.detail===0) onLayoutChange(selectTab(layout,node.id,id));}}
            onKeyDown={e=>{
              if(e.key==="Delete"&&closable){e.preventDefault();dismiss(node.id,id);return;}
              const offset=e.key==="ArrowRight"?1:e.key==="ArrowLeft"?-1:0;
              const indexTo=e.key==="Home"?0:e.key==="End"?node.tabs.length-1:offset?(index+offset+node.tabs.length)%node.tabs.length:index;
              if (indexTo!==index) {
                e.preventDefault();
                const next=node.tabs[indexTo];
                e.currentTarget.ownerDocument.getElementById(scope+"-tab-"+encodeURIComponent(next))?.focus();
                onLayoutChange(selectTab(layout,node.id,next));
              }
            }}
            onPointerDown={e=>begin(e,node,id)}>
            {panels[id]?.title??id}
          </button>
          {closable&&<button type="button" className="di-tab-close" aria-label={"Close "+(panels[id]?.title??id)}
            onPointerDown={e=>e.stopPropagation()} onClick={()=>dismiss(node.id,id)}>
            <span aria-hidden="true">×</span></button>}
          </span>;
        })}
        </div>
        <div className="di-grip" title="Drag the whole panel" aria-hidden="true"><span/></div>
      </header>
      {node.tabs.length?<div className="di-content" role="tabpanel" tabIndex={0}
        id={scope+"-tab-"+encodeURIComponent(node.active)+"-panel"}
        aria-labelledby={scope+"-tab-"+encodeURIComponent(node.active)}>{panels[node.active]?.content}</div>
        :<div className="di-content di-empty">No panels open.</div>}
      {target?.stack===node.id && !target.anchor && <div className={"di-dock-preview di-dock-"+target.edge} aria-hidden="true"/>}
    </section>;
  }
  function renderSplit(node:Split):React.ReactNode {
    const horizontal=node.axis==="horizontal";
    const size=horizontal ? {gridTemplateColumns:`minmax(0,${node.ratio}fr) var(--di-divider-size) minmax(0,${1-node.ratio}fr)`}
      : {gridTemplateRows:`minmax(0,${node.ratio}fr) var(--di-divider-size) minmax(0,${1-node.ratio}fr)`};
    return <div className="di-split" data-axis={node.axis} style={size}>
      {render(node.first)}
      <div className="di-divider" tabIndex={0} role="separator" aria-label="Resize panels"
        aria-orientation={horizontal?"vertical":"horizontal"} aria-valuenow={Math.round(node.ratio*100)} aria-valuemin={12} aria-valuemax={88}
        onKeyDown={e=>{
          const delta=(horizontal?e.key==="ArrowRight":e.key==="ArrowDown")?.04:(horizontal?e.key==="ArrowLeft":e.key==="ArrowUp")?-.04:0;
          if (delta) {e.preventDefault();onLayoutChange(resizeSplit(layout,node.id,node.ratio+delta));}
        }}
        onPointerDown={e=>{if(e.isPrimary&&e.button===0)e.currentTarget.setPointerCapture(e.pointerId);}}
        onPointerMove={e=>{
          const divider=e.currentTarget;
          if(!divider.hasPointerCapture(e.pointerId))return;
          const box=divider.parentElement?.getBoundingClientRect();
          if (!box) return;
          const ratio=horizontal?(e.clientX-box.left)/Math.max(1,box.width):(e.clientY-box.top)/Math.max(1,box.height);
          const {layout:latest,onLayoutChange:apply}=current.current;
          const updated=resizeSplit(latest,node.id,ratio);
          if(updated!==latest)apply(updated);
        }}/>
      {render(node.second)}
    </div>;
  }
  const render=(node:Layout):React.ReactNode=>node.kind==="stack"?renderStack(node):renderSplit(node);
  return <div ref={root} data-dear-workspace="" tabIndex={-1} className={["di-workspace",className].filter(Boolean).join(" ")} style={styles}
    onPointerMove={onMove} onPointerUp={onDrop} onPointerCancel={cancel}>
    {render(layout)}
    <div className="di-drag-ghost" ref={ghost} hidden aria-hidden="true"/>
    <span className="di-sr" role="status">{announcement}</span>
  </div>;
}
