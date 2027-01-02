import * as React from "react";
import {closeTab, findStack, moveStack, moveTab, reorderTab, resizeSplit, restoreTab, selectTab, type Edge, type Layout, type Split, type Stack} from "./layout.js";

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

export interface FloatingPanel { readonly tab: string; readonly group: string; readonly x: number; readonly y: number; }

export interface WorkspacePanel {
  title:string;
  content:React.ReactNode;
  closable?:boolean;
  /** Controls shown in the header while this panel is active or floating. */
  headerActions?:React.ReactNode;
}
const hasHeaderActions=(actions:React.ReactNode)=>actions!=null&&typeof actions!=="boolean"&&actions!=="";

export interface WorkspaceProps {
  /** Keeps tab selection available while preventing layout changes by the user. */
  locked?: boolean;
  /** Retain the tab strip of a one-panel stack while positions are locked. */
  showSingleTabsWhenLocked?: boolean;
  /** Enables the Float action and Alt-drag for docked tabs. */
  allowFloating?: boolean;
  /** Drop a tab or a one-panel stack header in open workspace space to float it without a modifier. Requires allowFloating. */
  floatOnDrop?: boolean;
  floatingPanels?: readonly FloatingPanel[];
  onFloatingPanelsChange?: (panels: readonly FloatingPanel[]) => void;
  layout: Layout;
  onLayoutChange: (layout: Layout) => void;
  panels: Readonly<Record<string,WorkspacePanel>>;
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
export function Workspace({layout,onLayoutChange,panels,className,theme,tabShape,locked=false,showSingleTabsWhenLocked=false,closableTabs=false,allowFloating=false,floatOnDrop=false,floatingPanels,onFloatingPanelsChange}:WorkspaceProps) {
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
  const [localFloating,setLocalFloating]=React.useState<readonly FloatingPanel[]>([]);
  const floating=floatingPanels??localFloating;
  const [frontFloating,setFrontFloating]=React.useState<string>();
  const floatingDrag=React.useRef<{tab:string;pointer:number;start:Point;origin:Point}|null>(null);
  const current=React.useRef({layout,onLayoutChange});
  current.current={layout,onLayoutChange};

    function updateFloating(next: readonly FloatingPanel[]) {
    if (floatingPanels === undefined) setLocalFloating(next);
    onFloatingPanelsChange?.(next);
  }
  function floatTab(group: string, tab: string, position?: Point) {
    if (locked || !allowFloating || (floatingPanels !== undefined && !onFloatingPanelsChange) ||
        floating.some(panel => panel.tab===tab)) return;
    const latest=current.current.layout, updated=closeTab(latest,group,tab);
    if(updated===latest)return;
    const offset=20+floating.length*24;
    updateFloating([...floating,{tab,group,x:position?.x??offset,y:position?.y??offset+30}]);
    setFrontFloating(tab);
    current.current.onLayoutChange(updated);
    say((panels[tab]?.title??tab)+" floated");
    requestAnimationFrame(()=>root.current?.ownerDocument.getElementById(scope+"-float-"+encodeURIComponent(tab))?.focus());
  }
  function dockTab(panel: FloatingPanel, group = panel.group, edge: Edge = "center") {
    if (locked || floatingPanels !== undefined && !onFloatingPanelsChange) return;
    const latest=current.current.layout, updated=restoreTab(latest,group,panel.tab,edge,scope+"-restored-"+(++counter.current));
    if(updated===latest)return;
    updateFloating(floating.filter(item=>item!==panel));
    current.current.onLayoutChange(updated);
    say((panels[panel.tab]?.title??panel.tab)+" docked");
    requestAnimationFrame(()=>root.current?.ownerDocument.getElementById(scope+"-tab-"+encodeURIComponent(panel.tab))?.focus());
  }
  function moveFloating(panel: FloatingPanel, x: number, y: number) {
    if (locked || floatingPanels !== undefined && !onFloatingPanelsChange) return;
    const width=root.current?.clientWidth??0, height=root.current?.clientHeight??0;
    const next={...panel,x:Math.max(0,Math.min(x,width-Math.min(260,width))),
      y:Math.max(0,Math.min(y,height-Math.min(168,height)))};
    updateFloating(floating.map(item=>item.tab===panel.tab?next:item));
  }
  function floatingDockTarget(x:number,y:number):Target|null {
    const workspace=root.current;
    if(!workspace)return null;
    for(const hit of workspace.ownerDocument.elementsFromPoint(x,y)){
      if(hit.closest(".di-floating-panel"))continue;
      if(hit.closest("[data-dear-workspace]")!==workspace)return null;
      const stack=hit.closest<HTMLElement>("[data-dock-stack]");
      if(!stack?.dataset.dockStack)continue;
      if(hit.closest(".di-header")||stack.querySelector(".di-empty"))return {stack:stack.dataset.dockStack,edge:"center"};
      const edge=edgeAt(stack.getBoundingClientRect(),{x,y});
      return edge==="center"?null:{stack:stack.dataset.dockStack,edge};
    }
    return null;
  }
  function renderHeaderActions(id:string) {
    const panel=panels[id];
    if(!panel||!hasHeaderActions(panel.headerActions))return null;
    return <div key={id} className="di-header-actions" role="group" aria-label={panel.title+" actions"}
      onPointerDown={e=>{
        // Floating headers check the action target themselves so the window still comes to the front.
        if(!e.currentTarget.closest(".di-floating-header"))e.stopPropagation();
      }}
      onDoubleClick={e=>e.stopPropagation()}
      onDragStart={e=>e.stopPropagation()}>{panel.headerActions}</div>;
  }
  function renderFloating(panel: FloatingPanel) {
    const name=panels[panel.tab]?.title??panel.tab;
    const label=scope+"-float-title-"+encodeURIComponent(panel.tab);
    return <section key={panel.tab} className="di-floating-panel" aria-labelledby={label}
      onPointerDown={()=>setFrontFloating(panel.tab)} onFocus={()=>setFrontFloating(panel.tab)}
      style={{zIndex:panel.tab===frontFloating?3:2,left:
      "clamp(0px, "+panel.x+"px, max(0px, 100% - min(260px, 100%)))",
      top:"clamp(0px, "+panel.y+"px, max(0px, 100% - min(168px, 100%)))"}}>
      <header className="di-floating-header" id={scope+"-float-"+encodeURIComponent(panel.tab)}
        tabIndex={locked?-1:0} data-layout-locked={locked||undefined} aria-label={locked?name+" floating window":name+" floating window. Arrow keys move the window."}
        onKeyDown={e=>{
          if(locked||e.target!==e.currentTarget)return;
          const offsets:Record<string,Point>={ArrowLeft:{x:-12,y:0},ArrowRight:{x:12,y:0},ArrowUp:{x:0,y:-12},ArrowDown:{x:0,y:12}};
          const offset=offsets[e.key];
          if(!offset)return;
          e.preventDefault();
          const windowBox=e.currentTarget.parentElement?.getBoundingClientRect(), workspaceBox=root.current?.getBoundingClientRect();
          if(windowBox&&workspaceBox)moveFloating(panel,windowBox.left-workspaceBox.left+offset.x,windowBox.top-workspaceBox.top+offset.y);
        }}
        onPointerDown={e=>{
          const action=e.currentTarget.querySelector(".di-header-actions");
          if(action&&action.contains(e.target as Node))return;
          if(locked||e.button!==0||!e.isPrimary||!root.current)return;
          const box=e.currentTarget.parentElement?.getBoundingClientRect(), space=root.current.getBoundingClientRect();
          if(!box)return;
          e.stopPropagation();
          e.currentTarget.focus({preventScroll:true});
          e.currentTarget.setPointerCapture(e.pointerId);
          floatingDrag.current={tab:panel.tab,pointer:e.pointerId,start:{x:e.clientX,y:e.clientY},origin:{x:box.left-space.left,y:box.top-space.top}};
          setFrontFloating(panel.tab);
        }}
        onLostPointerCapture={()=>{if(floatingDrag.current?.tab===panel.tab){floatingDrag.current=null;setTarget(null);}}}>
        <strong id={label}>{name}</strong>
        {renderHeaderActions(panel.tab)}
        {!locked&&<button type="button" onPointerDown={e=>e.stopPropagation()} onClick={()=>dockTab(panel)}
          aria-label={"Dock "+name}>Dock</button>}
      </header>
      <div className="di-floating-content">{panels[panel.tab]?.content}</div>
    </section>;
  }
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
    const edge=edgeAt(element.getBoundingClientRect(),point);
    if(allowFloating&&floatOnDrop&&drag.current?.tab!==undefined){
      if(hit?.closest(".di-header"))return {stack:element.dataset.dockStack,edge:"center"};
      if(edge==="center")return null;
    }
    return {stack:element.dataset.dockStack,edge};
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
  function workspacePoint(p:Point):Point|undefined {
    const workspace=root.current;
    if(!workspace)return;
    const box=workspace.getBoundingClientRect();
    if(p.x<box.left||p.x>box.right||p.y<box.top||p.y>box.bottom)return;
    const hit=workspace.ownerDocument.elementFromPoint(p.x,p.y);
    if(hit?.closest("[data-dear-workspace]")!==workspace||hit.closest(".di-floating-panel"))return;
    return {x:p.x-box.left,y:p.y-box.top};
  }
  function onMove(e:React.PointerEvent<HTMLDivElement>) {
    const detached = floatingDrag.current;
    if (detached?.pointer === e.pointerId) {
      if (locked || (e.pointerType === "mouse" && !(e.buttons & 1))) {
        floatingDrag.current = null;
        setTarget(null);
        return;
      }
      const panel = floating.find(item => item.tab === detached.tab);
      const dx = e.clientX - detached.start.x, dy = e.clientY - detached.start.y;
      if (!panel || Math.hypot(dx,dy) < 4) return;
      const candidate = floatingDockTarget(e.clientX,e.clientY);
      setTarget(old=>candidate?.stack===old?.stack&&candidate?.edge===old?.edge?old:candidate);
      moveFloating(panel,detached.origin.x+dx,detached.origin.y+dy);
      return;
    }
    const job=drag.current;
    if (!job || job.pointer!==e.pointerId) return;
    const last={x:e.clientX,y:e.clientY};
    job.last=last;
    const forceFloat=e.altKey;
    if (!job.started && Math.hypot(last.x-job.start.x,last.y-job.start.y)<4) return;
    job.started=true;
    skipClick.current=true;
    if (frame.current===null) frame.current=requestAnimationFrame(()=>{
      frame.current=null;
      const active=drag.current;
      const openSpace=active?.tab!==undefined&&workspacePoint(active.last);
      const hit=active && !(allowFloating&&forceFloat&&openSpace) ? getTarget(active.last):null;
      if (active && ghost.current) {
        ghost.current.textContent=allowFloating&&openSpace&&!hit&&(forceFloat||floatOnDrop) ? "Float "+active.label : active.label;
        ghost.current.style.transform=`translate3d(${active.last.x+15}px,${active.last.y+15}px,0)`;
        ghost.current.hidden=false;
      }
      const next=hit && !(active?.tab===undefined && active?.source===hit.stack) ? hit:null;
      setTarget(old=>old?.stack===next?.stack && old?.edge===next?.edge && old?.anchor===next?.anchor && old?.after===next?.after ? old:next);
    });
  }
  function onDrop(e:React.PointerEvent<HTMLDivElement>) {
    const detached = floatingDrag.current;
    if (detached?.pointer === e.pointerId) {
      floatingDrag.current = null;
      setTarget(null);
      if (locked || Math.hypot(e.clientX-detached.start.x,e.clientY-detached.start.y)<4) return;
      const panel = floating.find(item => item.tab === detached.tab);
      const candidate = floatingDockTarget(e.clientX,e.clientY);
      if (panel && candidate) dockTab(panel,candidate.stack,candidate.edge);
      return;
    }
    const job=drag.current;
    if (!job||job.pointer!==e.pointerId) return;
    const point={x:e.clientX,y:e.clientY};
    const next=job.started ? getTarget(point):null;
    if(allowFloating&&job.started&&job.tab!==undefined&&(e.altKey||floatOnDrop&&!next)){
      const space=workspacePoint(point);
      if(space){
        floatTab(job.source,job.tab,{x:space.x-30,y:space.y-15});
        cancel();return;
      }
    }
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
    if(locked||e.button!==0||!e.isPrimary)return;
    e.stopPropagation();
    skipClick.current=false;
    const start={x:e.clientX,y:e.clientY};
    const label=tab===undefined ? "Panel · "+(panels[node.active]?.title??node.active) : (panels[tab]?.title??tab);
    drag.current={pointer:e.pointerId,source:node.id,tab,label,start,last:start,started:false};
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function dismiss(group:string,tab:string){
    if(locked||!(panels[tab]?.closable??closableTabs))return;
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
    const hideSingle = locked && !showSingleTabsWhenLocked && node.tabs.length === 1 && !hasHeaderActions(panels[node.active]?.headerActions);
    const headerTab = allowFloating && floatOnDrop && node.tabs.length === 1 ? node.active : undefined;
    return <section className="di-stack" data-dock-stack={node.id} data-single-tab-hidden={hideSingle||undefined}>
      <header className="di-header" hidden={hideSingle} data-layout-locked={locked||undefined} onPointerDown={e=>begin(e,node,headerTab)}
        onLostPointerCapture={()=>{if(drag.current?.source===node.id)cancel();}}>
        <div className="di-tabs" role="tablist" aria-label="Docked panels">
        {node.tabs.map((id,index)=>{
          const tabId=scope+"-tab-"+encodeURIComponent(id), panelId=tabId+"-panel";
          const closable=!locked&&(panels[id]?.closable??closableTabs);
          const mark=target?.stack===node.id&&target.anchor===id?(target.after?"after":"before"):undefined;
          return <span className="di-tab-item" key={id} role="presentation" data-di-tab={id} data-shape={tabShape} data-insert={mark} data-selected={id===node.active}>
          {tabShape && <span className="di-tab-skin" aria-hidden="true"/>}
          <button id={tabId} type="button" role="tab" aria-controls={panelId}
            aria-selected={id===node.active} data-layout-locked={locked||undefined} aria-keyshortcuts={!locked&&allowFloating?"Alt+Shift+F":undefined} tabIndex={id===node.active?0:-1}
            onClick={e=>{if (locked || !skipClick.current || e.detail===0) onLayoutChange(selectTab(layout,node.id,id));}}
            onKeyDown={e=>{
              if(!locked&&allowFloating&&e.altKey&&e.shiftKey&&!e.ctrlKey&&!e.metaKey&&e.code==="KeyF"){e.preventDefault();floatTab(node.id,id);return;}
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
        {node.tabs.length>0&&renderHeaderActions(node.active)}
        {!locked&&allowFloating&&!floatOnDrop&&node.active&&<button type="button" className="di-float-action"
          aria-label={"Float "+(panels[node.active]?.title??node.active)}
          onPointerDown={e=>e.stopPropagation()} onClick={()=>floatTab(node.id,node.active)}>Float</button>}
        {!locked&&<div className="di-grip" title={headerTab === undefined ? "Drag the whole panel" : "Drag to move or float this panel"} aria-hidden="true"><span/></div>}
      </header>
      {node.tabs.length?<div className="di-content" role={hideSingle?"region":"tabpanel"} tabIndex={0}
        id={scope+"-tab-"+encodeURIComponent(node.active)+"-panel"}
        aria-labelledby={hideSingle?undefined:scope+"-tab-"+encodeURIComponent(node.active)}
        aria-label={hideSingle?(panels[node.active]?.title??node.active):undefined}>{panels[node.active]?.content}</div>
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
      <div className="di-divider" tabIndex={locked?-1:0} data-layout-locked={locked||undefined} role="separator" aria-hidden={locked||undefined} aria-label="Resize panels"
        aria-orientation={horizontal?"vertical":"horizontal"} aria-valuenow={Math.round(node.ratio*100)} aria-valuemin={12} aria-valuemax={88}
        onKeyDown={e=>{
          if(locked)return;
          const delta=(horizontal?e.key==="ArrowRight":e.key==="ArrowDown")?.04:(horizontal?e.key==="ArrowLeft":e.key==="ArrowUp")?-.04:0;
          if (delta) {e.preventDefault();onLayoutChange(resizeSplit(layout,node.id,node.ratio+delta));}
        }}
        onPointerDown={e=>{if(!locked&&e.isPrimary&&e.button===0)e.currentTarget.setPointerCapture(e.pointerId);}}
        onPointerMove={e=>{
          const divider=e.currentTarget;
          if(locked||!divider.hasPointerCapture(e.pointerId))return;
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
  React.useLayoutEffect(()=>{
    if(locked){floatingDrag.current=null;cancel();skipClick.current=false;}
  },[locked]);
  React.useLayoutEffect(()=>{
    const focused = root.current?.ownerDocument.activeElement;
    const hiddenHeader = focused?.closest(".di-header[hidden]");
    if (hiddenHeader && root.current?.contains(hiddenHeader)) {
      (hiddenHeader.nextElementSibling as HTMLElement | null)?.focus({preventScroll:true});
    }
  },[locked,showSingleTabsWhenLocked,layout]);
  const render=(node:Layout):React.ReactNode=>node.kind==="stack"?renderStack(node):renderSplit(node);
  return <div ref={root} data-dear-workspace="" data-layout-locked={locked||undefined} data-floating={allowFloating||undefined} tabIndex={-1} className={["di-workspace",className].filter(Boolean).join(" ")} style={styles}
    onPointerMove={onMove} onPointerUp={onDrop} onPointerCancel={e=>{if(floatingDrag.current?.pointer===e.pointerId)floatingDrag.current=null;cancel();}}>
    {render(layout)}
    {allowFloating&&floating.map(renderFloating)}
    <div className="di-drag-ghost" ref={ghost} hidden aria-hidden="true"/>
    <span className="di-sr" role="status">{announcement}</span>
  </div>;
}
