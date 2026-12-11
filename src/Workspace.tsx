import * as React from "react";
import {findStack, moveTab, resizeSplit, selectTab, type Edge, type Layout, type Split, type Stack} from "./layout.js";

export interface WorkspaceProps {
  layout: Layout;
  onLayoutChange: (layout: Layout) => void;
  panels: Readonly<Record<string,{title:string;content:React.ReactNode}>>;
  className?: string;
}
type Point = {x:number;y:number};
type Target = {stack:string;edge:Edge};
type Drag = {pointer:number; source:string;tab:string;start:Point;last:Point;started:boolean};
const edgeAt=(box:DOMRect,p:Point):Edge=>{
  const x=(p.x-box.left)/Math.max(box.width,1), y=(p.y-box.top)/Math.max(box.height,1);
  const edge=Math.min(x,1-x,y,1-y);
  return edge >= .23 ? "center" : edge === x ? "left" : edge === 1-x ? "right" : edge === y ? "top" : "bottom";
};
export function Workspace({layout,onLayoutChange,panels,className}:WorkspaceProps) {
  const scope=React.useId();
  const root=React.useRef<HTMLDivElement>(null);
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
    const element=workspace.ownerDocument.elementFromPoint(point.x,point.y)?.closest<HTMLElement>("[data-dock-stack]");
    if (!element || element.closest("[data-dear-workspace]")!==workspace || !element.dataset.dockStack) return null;
    return {stack:element.dataset.dockStack,edge:edgeAt(element.getBoundingClientRect(),point)};
  }
  function cancel() {
    drag.current=null;
    if (frame.current!==null) {cancelAnimationFrame(frame.current);frame.current=null;}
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
      const next=active ? getTarget(active.last):null;
      setTarget(old=>old?.stack===next?.stack && old?.edge===next?.edge ? old:next);
    });
  }
  function onDrop(e:React.PointerEvent<HTMLDivElement>) {
    const job=drag.current;
    if (!job||job.pointer!==e.pointerId) return;
    const next=job.started ? getTarget({x:e.clientX,y:e.clientY}):null;
    if (next) {
      const {layout:latest,onLayoutChange:apply}=current.current;
      const updated=moveTab(latest,job.source,job.tab,next.stack,next.edge,scope+"-panel-"+(++counter.current));
      if (updated!==latest) {apply(updated);say((panels[job.tab]?.title??job.tab)+" docked "+next.edge);}
    }
    cancel();
  }
  function renderStack(node:Stack) {
    return <section className="di-stack" data-dock-stack={node.id}>
      <div className="di-tabs" role="tablist" aria-label="Docked panels">
        {node.tabs.map((id,index)=>{
          const tabId=scope+"-tab-"+encodeURIComponent(id), panelId=tabId+"-panel";
          return <button key={id} id={tabId} type="button" role="tab" aria-controls={panelId}
            aria-selected={id===node.active} tabIndex={id===node.active?0:-1}
            onClick={e=>{if (!skipClick.current || e.detail===0) onLayoutChange(selectTab(layout,node.id,id));}}
            onKeyDown={e=>{
              const offset=e.key==="ArrowRight"?1:e.key==="ArrowLeft"?-1:0;
              const indexTo=e.key==="Home"?0:e.key==="End"?node.tabs.length-1:offset?(index+offset+node.tabs.length)%node.tabs.length:index;
              if (indexTo!==index) {
                e.preventDefault();
                const next=node.tabs[indexTo];
                e.currentTarget.ownerDocument.getElementById(scope+"-tab-"+encodeURIComponent(next))?.focus();
                onLayoutChange(selectTab(layout,node.id,next));
              }
            }}
            onPointerDown={e=>{
              if (e.button!==0 || !e.isPrimary) return;
              skipClick.current=false;
              const start={x:e.clientX,y:e.clientY};
              drag.current={pointer:e.pointerId,source:node.id,tab:id,start,last:start,started:false};
              e.currentTarget.setPointerCapture(e.pointerId);
            }} onLostPointerCapture={()=>{if(drag.current?.source===node.id)cancel();}}>
            {panels[id]?.title??id}
          </button>;
        })}
      </div>
      <div className="di-content" role="tabpanel" tabIndex={0}
        id={scope+"-tab-"+encodeURIComponent(node.active)+"-panel"}
        aria-labelledby={scope+"-tab-"+encodeURIComponent(node.active)}>{panels[node.active]?.content}</div>
      {target?.stack===node.id && <div className={"di-dock-preview di-dock-"+target.edge} aria-hidden="true"/>}
    </section>;
  }
  function renderSplit(node:Split):React.ReactNode {
    const horizontal=node.axis==="horizontal";
    const size=horizontal ? {gridTemplateColumns:`minmax(0,${node.ratio}fr) 7px minmax(0,${1-node.ratio}fr)`}
      : {gridTemplateRows:`minmax(0,${node.ratio}fr) 7px minmax(0,${1-node.ratio}fr)`};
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
  return <div ref={root} data-dear-workspace="" className={["di-workspace",className].filter(Boolean).join(" ")}
    onPointerMove={onMove} onPointerUp={onDrop} onPointerCancel={cancel}>
    {render(layout)}
    <span className="di-sr" role="status">{announcement}</span>
  </div>;
}
