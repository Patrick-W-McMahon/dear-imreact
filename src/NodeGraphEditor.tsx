import {useEffect,useId,useLayoutEffect,useMemo,useRef,useState,type CSSProperties,type KeyboardEvent,type MouseEvent,type PointerEvent,type ReactNode} from "react";
import {PanZoomViewport,type ViewportTransform} from "./PanZoomViewport.js";
import {nodeGraphAnchor,nodeGraphMetrics,nodeGraphRefEqual,nodeGraphRefKey,nodeGraphSize,nodeGraphWire,placeNodeGraphNode,
  createNodeGraphValidator,nodeGraphGestureSnapshot,resizeNodeGraphNode,type NodeGraphRect,type NodeGraphCorner,type NodeGraphConnection,type NodeGraphEdge,type NodeGraphEditInput,
  type NodeGraphNode,type NodeGraphPoint,type NodeGraphPort,type NodeGraphPortRef} from "./nodeGraphModel.js";

export interface NodeGraphConnectProposal extends NodeGraphConnection {
  /** Host removes these exact IDs and adds its own new stable edge ID in one controlled update. */
  replaceEdgeIds:readonly string[];
  input:NodeGraphEditInput;
}
export interface NodeGraphEditorProps {
  label:string; nodes:readonly NodeGraphNode[]; edges:readonly NodeGraphEdge[];
  width?:number; height?:number; grid?:number; viewportHeight?:number;
  viewport?:ViewportTransform; onViewportChange?:(value:ViewportTransform)=>void;
  selectedNodeId?:string; selectedEdgeId?:string;
  onSelectNode?:(id:string)=>void; onSelectEdge?:(id:string)=>void;
  onMove?:(id:string,position:NodeGraphPoint,input:NodeGraphEditInput)=>void;
  onResize?:(id:string,rect:NodeGraphRect,input:NodeGraphEditInput)=>void;
  onConnect?:(proposal:NodeGraphConnectProposal)=>void;
  onDisconnect?:(edgeId:string,input:NodeGraphEditInput)=>void;
  /** Optional controls rendered below fixed port rows, inside node.bodyHeight. Host owns them. */
  renderBody?:(node:NodeGraphNode)=>ReactNode;
  className?:string;
}
type LayoutGesture={kind:"move"|"resize";id:string;pointer:number;capture:HTMLButtonElement;start:NodeGraphPoint;
  initial:NodeGraphNode;original:NodeGraphNode;next:NodeGraphNode;moved:boolean;snapshot:string;corner?:NodeGraphCorner;pointerType:string};
type WireGesture={kind:"wire";from:NodeGraphPortRef;pointer:number;capture:HTMLButtonElement;start:NodeGraphPoint;moved:boolean;snapshot:string};
type Gesture=LayoutGesture|WireGesture;
type EdgePressKind="curve"|"midpoint"|"canvas-disconnect"|"list-select"|"list-disconnect";
const edgeIdentity=(edge:NodeGraphEdge)=>JSON.stringify([edge.id,edge.from.nodeId,edge.from.portId,edge.to.nodeId,edge.to.portId]);
type GesturePointer=Pick<globalThis.PointerEvent,"pointerId"|"clientX"|"clientY"|"shiftKey">;
type WirePreview={from:NodeGraphPortRef;point:NodeGraphPoint;target?:NodeGraphPortRef};
const bound=(x:number|undefined,fallback:number,min:number,max:number)=>typeof x==="number"&&Number.isFinite(x)?Math.max(min,Math.min(max,x)):fallback;
const editableSelector="input,textarea,select,[contenteditable=true]";
const arrows:Record<string,NodeGraphPoint>={ArrowLeft:{x:-1,y:0},ArrowRight:{x:1,y:0},ArrowUp:{x:0,y:-1},ArrowDown:{x:0,y:1}};
function describeRef(nodes:readonly NodeGraphNode[],ref:NodeGraphPortRef){const n=nodes.find(x=>x.id===ref.nodeId);
  return n?n.label+" / "+([...n.inputs,...n.outputs].find(p=>p.id===ref.portId)?.label??ref.portId):ref.nodeId+" / "+ref.portId;}
function sameGeometry(a:NodeGraphNode,b:NodeGraphNode){
  return a.x===b.x&&a.y===b.y&&a.width===b.width&&a.height===b.height&&a.bodyHeight===b.bodyHeight;
}
export function NodeGraphEditor({label,nodes,edges,width=1200,height=800,grid=16,viewportHeight=480,
  viewport,onViewportChange,selectedNodeId,selectedEdgeId,onSelectNode,onSelectEdge,onMove,onResize,onConnect,onDisconnect,
  renderBody,className}:NodeGraphEditorProps){
  const id=useId(),helpId=id+"-graph-help";
  const validator=useMemo(()=>createNodeGraphValidator(nodes,edges),[nodes,edges]);
  const issues=validator.issues;
  const w=bound(width,1200,640,8192),h=Math.max(bound(height,800,320,8192),
    issues.length?320:Math.max(320,...nodes.map(n=>nodeGraphSize(n).height)));
  const step=bound(grid,16,0,256);
  const placed=useMemo(()=>new Map(issues.length?[]:nodes.map(n=>[n.id,placeNodeGraphNode(n,w,h)] as const)),[nodes,issues,w,h]);
  const stage=useRef<HTMLDivElement>(null),gesture=useRef<Gesture|null>(null);
  const suppressClick=useRef<string|null>(null);
  const [draft,setDraft]=useState<NodeGraphNode|null>(null);
  const [armed,setArmed]=useState<NodeGraphPortRef|null>(null);
  const armedSnapshot=useRef<string|null>(null);
  const [shift,setShift]=useState(false);
  const [wireAction,setWireAction]=useState<{id:string;snapshot:string}|null>(null);
  const wirePress=useRef<{identity:string;kind:EdgePressKind;snapshot:string}|null>(null);
  const portCounts=useMemo(()=>{
    const counts=new Map<string,number>();
    if(!issues.length)for(const edge of edges)for(const ref of [edge.from,edge.to]){
      const key=nodeGraphRefKey(ref);counts.set(key,(counts.get(key)??0)+1);
    }
    return counts;
  },[edges,issues]);
  const snapshot=useMemo(()=>issues.length?"invalid":nodeGraphGestureSnapshot(nodes,edges,w,h,step),[nodes,edges,w,h,step,issues]);
  const committedSnapshot=useRef<string|null>(null);
  useLayoutEffect(()=>{
    committedSnapshot.current=snapshot;
    return ()=>{committedSnapshot.current=null;wirePress.current=null;};
  },[snapshot]);
  const actionEdge=wireAction?.snapshot===snapshot?wireAction.id:null;
  useEffect(()=>{if(wireAction&&wireAction.snapshot!==snapshot)setWireAction(null);},[wireAction,snapshot]);
  useLayoutEffect(()=>{
    if(actionEdge===null)return;
    // Scope an outside press to this graph instance. Do not intercept the
    // target's own action or shift focus; the listener exists only while open.
    function outside(e:globalThis.PointerEvent){
      if(!e.isPrimary||e.button!==0)return;
      const target=e.target;
      if(target instanceof Element&&stage.current?.contains(target)&&
        target.closest(".di-node-graph-wire-action,.di-node-graph-wire-hit"))return;
      setWireAction(null);wirePress.current=null;
    }
    document.addEventListener("pointerdown",outside,true);
    return ()=>document.removeEventListener("pointerdown",outside,true);
  },[actionEdge]);
  const setArmedCurrent=(ref:NodeGraphPortRef|null)=>{armedSnapshot.current=ref?snapshot:null;setArmed(ref);};
  const eligibility=useMemo(()=>{const valid=new Set<string>();if(armed&&armedSnapshot.current===snapshot&&!issues.length)for(const n of nodes)for(const p of n.inputs){const ref={nodeId:n.id,portId:p.id};if(validator.propose(armed,ref,shift).ok)valid.add(nodeGraphRefKey(ref));}return valid;},[armed,snapshot,issues,nodes,validator,shift]);
  const [preview,setPreview]=useState<WirePreview|null>(null);
  const [message,setMessage]=useState("Choose an output to start a connection.");
  const [pendingResize,setPendingResize]=useState(false);
  const shown=(n:NodeGraphNode)=>draft?.id===n.id&&gesture.current?.snapshot===snapshot?draft:n;
  const portAt=(ref:NodeGraphPortRef,side:"input"|"output")=>{
    const n=placed.get(ref.nodeId);return n?nodeGraphAnchor(shown(n),ref.portId,side):undefined;
  };
  const point=(clientX:number,clientY:number):NodeGraphPoint|undefined=>{
    const box=stage.current?.getBoundingClientRect();
    if(!box||box.width<=0||box.height<=0)return;
    return {x:(clientX-box.left)*w/box.width,y:(clientY-box.top)*h/box.height};
  };
  function release(g:Gesture){
    try{if(g.capture.hasPointerCapture(g.pointer))g.capture.releasePointerCapture(g.pointer);}catch{/* removed target */}
  }
  function clearGesture(){
    const g=gesture.current;gesture.current=null;setDraft(null);setPreview(null);setPendingResize(false);
    if(g)release(g);
  }
  function cancel(){
    clearGesture();setArmed(null);setWireAction(null);wirePress.current=null;setMessage("Connection or edit cancelled.");
  }
  useEffect(()=>{
    function blur(){const active=gesture.current;gesture.current=null;
      if(active)release(active);setDraft(null);setPreview(null);setPendingResize(false);setArmed(null);armedSnapshot.current=null;setShift(false);setWireAction(null);wirePress.current=null;}
    const keys=(e:globalThis.KeyboardEvent)=>setShift(e.shiftKey);
    window.addEventListener("blur",blur);window.addEventListener("keydown",keys);window.addEventListener("keyup",keys);
    return ()=>{window.removeEventListener("blur",blur);window.removeEventListener("keydown",keys);window.removeEventListener("keyup",keys);const active=gesture.current;gesture.current=null;if(active)release(active);};
  },[]);
  useEffect(()=>{
    const g=gesture.current;
    if(issues.length||(g&&g.snapshot!==snapshot)||(armed&&armedSnapshot.current!==snapshot)){
      gesture.current=null;if(g){suppressClick.current=g.kind==="wire"?nodeGraphRefKey(g.from):g.id;release(g);}
      setDraft(null);setPreview(null);setPendingResize(false);setArmed(null);armedSnapshot.current=null;
      setMessage("Edit cancelled because the controlled graph changed.");
    }
  },[issues,snapshot,armed]);
  function inputAt(clientX:number,clientY:number):NodeGraphPortRef|undefined{
    const hit=document.elementFromPoint(clientX,clientY)?.closest<HTMLElement>("[data-di-graph-port='input']");
    if(!hit||!stage.current?.contains(hit)||hit.dataset.nodeId===undefined||hit.dataset.portId===undefined)return;
    const ref={nodeId:hit.dataset.nodeId,portId:hit.dataset.portId};
    return placed.get(ref.nodeId)?.inputs.some(p=>p.id===ref.portId)?ref:undefined;
  }
  function connect(from:NodeGraphPortRef,to:NodeGraphPortRef,replace:boolean,input:NodeGraphEditInput){
    if(!onConnect){setMessage("Connections are read-only.");return;}
    const result=validator.propose(from,to,replace);
    if(!result.ok){setMessage(result.reason);return;}
    onConnect({...result.connection,replaceEdgeIds:result.replaceEdgeIds,input});
    setArmed(null);
    setMessage(result.replaceEdgeIds.length?"Replacement proposed.":"Connection proposed.");
  }
  function activatePort(ref:NodeGraphPortRef,side:"input"|"output",replace:boolean,input:NodeGraphEditInput){
    if(!onConnect||issues.length)return;
    if(side==="output"){
      if(armed&&nodeGraphRefEqual(armed,ref)){setArmed(null);setMessage("Connection cancelled.");}
      else{setArmedCurrent(ref);setMessage("Output selected: "+describeRef(nodes,ref)+". Choose a compatible input.");}
    }else if(armed&&armedSnapshot.current===snapshot)connect(armed,ref,replace,input);
    else setMessage("Choose an output first.");
  }
  function startWire(e:PointerEvent<HTMLButtonElement>,ref:NodeGraphPortRef){
    if(e.button!==0||!e.isPrimary||e.altKey||e.ctrlKey||e.metaKey||gesture.current||!onConnect)return;
    const at=point(e.clientX,e.clientY);if(!at)return;
    e.stopPropagation();suppressClick.current=null;setWireAction(null);wirePress.current=null;
    gesture.current={kind:"wire",from:ref,pointer:e.pointerId,capture:e.currentTarget,start:at,moved:false,snapshot};
    try{e.currentTarget.setPointerCapture(e.pointerId);}catch{/* window routing remains active */}
  }
  function moveWire(e:GesturePointer){
    const g=gesture.current;if(g?.kind!=="wire"||g.pointer!==e.pointerId)return;
    const at=point(e.clientX,e.clientY);if(!at)return;
    if(!g.moved&&Math.hypot(at.x-g.start.x,at.y-g.start.y)<4)return;
    if(g.snapshot!==snapshot){cancel();return;}
    g.moved=true;setShift(e.shiftKey);setArmedCurrent(g.from);
    setPreview({from:g.from,point:{x:Math.max(0,Math.min(w,at.x)),y:Math.max(0,Math.min(h,at.y))},target:inputAt(e.clientX,e.clientY)});
  }
  function endWire(e:GesturePointer,commit:boolean){
    const g=gesture.current;if(g?.kind!=="wire"||g.pointer!==e.pointerId)return;
    const at=point(e.clientX,e.clientY),moved=g.moved||!!at&&Math.hypot(at.x-g.start.x,at.y-g.start.y)>=4;
    if(g.snapshot!==snapshot){suppressClick.current=nodeGraphRefKey(g.from);cancel();return;}
    const target=commit&&moved?inputAt(e.clientX,e.clientY):undefined;
    clearGesture();
    if(!commit){setArmed(null);setMessage("Connection cancelled.");return;}
    if(moved){
      suppressClick.current=nodeGraphRefKey(g.from);
      if(target)connect(g.from,target,e.shiftKey,"pointer");
      else{setArmed(null);setMessage("Wire cancelled: drop on an input.");}
    }
  }
  function portClick(e:MouseEvent<HTMLButtonElement>,ref:NodeGraphPortRef,side:"input"|"output"){
    if(e.altKey||e.ctrlKey||e.metaKey)return;
    if(e.detail>0&&suppressClick.current===nodeGraphRefKey(ref)){suppressClick.current=null;return;}
    activatePort(ref,side,e.shiftKey,e.detail===0?"keyboard":"pointer");
  }
  function portKey(e:KeyboardEvent<HTMLButtonElement>,ref:NodeGraphPortRef,side:"input"|"output"){
    if(e.key==="Enter"||e.key===" "){
      e.preventDefault();e.stopPropagation();
      activatePort(ref,side,e.shiftKey,"keyboard");
    }
  }
  function startLayout(e:PointerEvent<HTMLButtonElement>,n:NodeGraphNode,kind:"move"|"resize",corner?:NodeGraphCorner){
    if(e.button!==0||!e.isPrimary||e.altKey||e.ctrlKey||e.metaKey||gesture.current||
       (kind==="move"?!onMove:!onResize))return;
    const at=point(e.clientX,e.clientY),source=nodes.find(q=>q.id===n.id);if(!at||!source)return;
    e.stopPropagation();suppressClick.current=null;setWireAction(null);wirePress.current=null;
    gesture.current={kind,id:n.id,pointer:e.pointerId,capture:e.currentTarget,start:at,initial:n,original:{...source},next:n,moved:false,snapshot,corner,pointerType:e.pointerType};
    try{e.currentTarget.setPointerCapture(e.pointerId);}catch{/* window routing remains active */}
    setPendingResize(kind==="resize");
  }
  function layoutStillCurrent(g:LayoutGesture){
    if(gesture.current!==g)return false;
    if(g.snapshot===snapshot&&committedSnapshot.current===g.snapshot)return true;
    suppressClick.current=g.id;
    // A synchronous host callback may unmount before passive cleanup runs.
    if(committedSnapshot.current===null){gesture.current=null;release(g);}
    else cancel();
    return false;
  }
  function moveLayout(e:GesturePointer){
    const g=gesture.current;if(!g||g.kind==="wire"||g.pointer!==e.pointerId)return;
    const at=point(e.clientX,e.clientY);if(!at)return;
    if(!layoutStillCurrent(g))return;
    const dx=at.x-g.start.x,dy=at.y-g.start.y;
    if(!g.moved&&Math.hypot(dx,dy)<4)return;
    if(!g.moved&&g.kind==="move"){
      suppressClick.current=g.id;onSelectNode?.(g.id);
      if(!layoutStillCurrent(g))return;
    }
    g.moved=true;
    const next=g.kind==="move"?placeNodeGraphNode({...g.initial,x:g.initial.x+dx,y:g.initial.y+dy},w,h,step):
      {...g.initial,...resizeNodeGraphNode(g.initial,g.corner??"se",{x:dx,y:dy},w,h)};
    g.next=next;setDraft(next);
  }
  function endLayout(e:GesturePointer,commit:boolean){
    const g=gesture.current;if(!g||g.kind==="wire"||g.pointer!==e.pointerId)return;
    if(!layoutStillCurrent(g))return;
    if(commit){const at=point(e.clientX,e.clientY);if(at){const dx=at.x-g.start.x,dy=at.y-g.start.y;
      if(g.moved||Math.hypot(dx,dy)>=4){
        if(!g.moved&&g.kind==="move"){
          suppressClick.current=g.id;onSelectNode?.(g.id);
          if(!layoutStillCurrent(g))return;
        }
        g.moved=true;
        g.next=g.kind==="move"?placeNodeGraphNode({...g.initial,x:g.initial.x+dx,y:g.initial.y+dy},w,h,step):{...g.initial,...resizeNodeGraphNode(g.initial,g.corner??"se",{x:dx,y:dy},w,h)};}}}
    clearGesture();
    const current=placed.get(g.id),source=nodes.find(q=>q.id===g.id);
    if(g.moved&&g.kind==="move")suppressClick.current=g.id;
    if(!commit||!g.moved||!current||!source||!sameGeometry(source,g.original)||!sameGeometry(current,g.initial))return;
    if(g.kind==="move"){
      if(g.next.x!==current.x||g.next.y!==current.y)onMove?.(g.id,{x:g.next.x,y:g.next.y},"pointer");
    }else if(!sameGeometry(g.next,current)){const size=nodeGraphSize(g.next);onResize?.(g.id,{x:g.next.x,y:g.next.y,width:size.width,height:size.height},"pointer");}
  }
  function lostLayoutCapture(e:PointerEvent<HTMLButtonElement>){
    const active=gesture.current;
    if(!active||active.kind==="wire"||active.pointer!==e.pointerId||active.capture!==e.currentTarget)return;
    // Browsers can lose a grip's capture while the primary button is still held.
    // Keep only the same valid mouse resize alive through the existing window router.
    // Other losses, pointer cancellation, blur, stale controlled data and unmount cancel.
    if(active.kind==="resize"&&active.pointerType==="mouse"&&e.pointerType==="mouse"&&(e.buttons&1)!==0&&
        active.capture.isConnected&&layoutStillCurrent(active))return;
    endLayout(e,false);
  }
  // Route an active gesture once, even when native pointer capture silently disappears.
  // The registered handlers are from the latest committed render, including controlled snapshot.
  // A mouse resize owns the primary button, regardless of capture state. A chord can
  // release primary through pointermove before the last button generates pointerup.
  useLayoutEffect(()=>{
    function routeMove(e:globalThis.PointerEvent){
      const active=gesture.current;if(!active||active.pointer!==e.pointerId)return;
      if(active.kind==="resize"&&active.pointerType==="mouse"&&(e.buttons&1)===0){
        endLayout(e,false);return;
      }
      if(active.kind==="wire")moveWire(e);else moveLayout(e);
    }
    function routeEnd(e:globalThis.PointerEvent){
      const active=gesture.current;if(!active||active.pointer!==e.pointerId)return;
      if(active.kind==="resize"&&active.pointerType==="mouse"&&e.type==="pointerup"&&
          (e.button!==0||(e.buttons&1)!==0)){
        if((e.buttons&1)===0)endLayout(e,false);
        return;
      }
      const commit=e.type==="pointerup";
      if(active.kind==="wire")endWire(e,commit);else endLayout(e,commit);
    }
    window.addEventListener("pointermove",routeMove,true);
    window.addEventListener("pointerup",routeEnd,true);
    window.addEventListener("pointercancel",routeEnd,true);
    return ()=>{window.removeEventListener("pointermove",routeMove,true);
      window.removeEventListener("pointerup",routeEnd,true);window.removeEventListener("pointercancel",routeEnd,true);};
  });
  function headerKey(e:KeyboardEvent<HTMLButtonElement>,n:NodeGraphNode){
    if(!onMove||gesture.current||e.altKey||e.ctrlKey||e.metaKey||!Object.hasOwn(arrows,e.key))return;
    e.preventDefault();e.stopPropagation();
    const a=arrows[e.key],amount=(step||4)*(e.shiftKey?4:1);
    const nudge=(v:number,sign:number)=>!sign?v:step?((sign>0?Math.floor(v/step):Math.ceil(v/step))+sign*(e.shiftKey?4:1))*step:v+sign*amount;
    const next=placeNodeGraphNode({...n,x:nudge(n.x,a.x),y:nudge(n.y,a.y)},w,h);
    if(next.x!==n.x||next.y!==n.y)onMove(n.id,{x:next.x,y:next.y},"keyboard");
  }
  function resizeKey(e:KeyboardEvent<HTMLButtonElement>,n:NodeGraphNode,corner:NodeGraphCorner){
    if(!onResize||gesture.current||e.altKey||e.ctrlKey||e.metaKey||!Object.hasOwn(arrows,e.key))return;
    e.preventDefault();e.stopPropagation();
    const amount=e.shiftKey?32:8,a=arrows[e.key],size=nodeGraphSize(n);
    const next=resizeNodeGraphNode(n,corner,{x:a.x*amount,y:a.y*amount},w,h);
    if(next.x!==n.x||next.y!==n.y||next.width!==size.width||next.height!==size.height)onResize(n.id,next,"keyboard");
  }
  function selectWire(edgeId:string,toggle=false){
    if(gesture.current||committedSnapshot.current!==snapshot||!edges.some(e=>e.id===edgeId))return;
    onSelectEdge?.(edgeId);
    // Selection is a host callback; a synchronous revision or unmount invalidates the action.
    if(committedSnapshot.current!==snapshot)return;
    if(onDisconnect)setWireAction(toggle&&actionEdge===edgeId?null:{id:edgeId,snapshot});
  }
  function disconnect(edgeId:string,input:NodeGraphEditInput){
    if(!onDisconnect||gesture.current||committedSnapshot.current!==snapshot||!edges.some(e=>e.id===edgeId))return;
    setWireAction(null);wirePress.current=null;setMessage("Disconnection proposed.");
    onDisconnect(edgeId,input);
  }
  function startEdgePress(e:PointerEvent<Element>,edge:NodeGraphEdge,kind:EdgePressKind){
    wirePress.current=e.isPrimary&&e.button===0&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&
      !gesture.current&&committedSnapshot.current===snapshot?{identity:edgeIdentity(edge),kind,snapshot}:null;
  }
  function acceptEdgeClick(e:MouseEvent<Element>,edge:NodeGraphEdge,kind:EdgePressKind){
    const press=wirePress.current;wirePress.current=null;
    if(e.altKey||e.ctrlKey||e.metaKey||gesture.current||committedSnapshot.current!==snapshot)return false;
    // Native keyboard/assistive activation has no pointer press. Any pointer click
    // requires the exact edge endpoints, control and committed revision that were pressed.
    if(e.detail===0)return kind!=="curve";
    return !!press&&press.identity===edgeIdentity(edge)&&press.kind===kind&&press.snapshot===snapshot;
  }
  function disconnectButton(e:MouseEvent<HTMLButtonElement>,edge:NodeGraphEdge,kind:"canvas-disconnect"|"list-disconnect"){
    if(!acceptEdgeClick(e,edge,kind)||(kind==="canvas-disconnect"&&actionEdge!==edge.id))return;
    disconnect(edge.id,e.detail===0?"keyboard":"pointer");
  }
  const canvasStyle:CSSProperties={width:w,height:h,position:"relative",isolation:"isolate",
    backgroundSize:step?step+"px "+step+"px":undefined,backgroundImage:step?undefined:"none"};
  const css:CSSProperties&{"--di-node-viewport-height":string}={"--di-node-viewport-height":bound(viewportHeight,480,180,1500)+"px"};
  const shownPreview=preview&&gesture.current?.snapshot===snapshot&&portAt(preview.from,"output");
  function renderPort(node:NodeGraphNode,port:NodeGraphPort,side:"input"|"output"){
    const ref={nodeId:node.id,portId:port.id};
    const active=side==="output"&&armed!==null&&armedSnapshot.current===snapshot&&nodeGraphRefEqual(armed,ref);
    const compatible=side==="input"&&eligibility.has(nodeGraphRefKey(ref));
    const cardinality=port.maxConnections===undefined?null:(portCounts.get(nodeGraphRefKey(ref))??0)+"/"+port.maxConnections;
    return <button type="button" key={port.id} className="di-node-graph-port" data-side={side}
      data-di-graph-port={side} data-node-id={node.id} data-port-id={port.id}
      data-panzoom-interactive="" data-compatible={compatible||undefined}
      aria-label={node.label+" "+side+" "+port.label+", "+port.type+(cardinality?", "+cardinality+" connections":"")}
      aria-pressed={side==="output"?active:undefined} disabled={!onConnect}
      onClick={e=>portClick(e,ref,side)} onKeyDown={e=>portKey(e,ref,side)}
      onPointerDown={side==="output"?e=>startWire(e,ref):undefined}
      onLostPointerCapture={side==="output"?e=>endWire(e,false):undefined}>
      <span className="di-node-graph-socket" aria-hidden="true"/>
      <span className="di-node-graph-port-name">{port.label}</span>
      <small className="di-node-graph-port-type">{port.type}{cardinality&&" · "+cardinality}</small>
    </button>;
  }
  if(issues.length)return <section aria-label={label} className="di-node-graph"><p role="alert">Invalid graph. Fix the controlled data before editing.</p>
    <ul>{issues.map((issue,i)=><li key={i}>{issue}</li>)}</ul></section>;
  return <section aria-label={label} className={["di-node-graph",className].filter(Boolean).join(" ")} style={css}
    onKeyDown={e=>{if(e.key==="Escape"&&(gesture.current||armed||actionEdge)&&!(e.target instanceof Element&&e.target.closest(editableSelector))){e.preventDefault();e.stopPropagation();cancel();}}}>
    <p id={helpId} className="di-node-graph-help">Drag a header or use its arrow keys. Drag an output to an input, or activate an output then an input. Shift-activate a single input to replace its wire. Select a wire or its midpoint to open wire actions; disconnect explicitly. Escape cancels.</p>
    <p role="status" aria-live="polite" className="di-node-graph-status">{message}</p>
    <PanZoomViewport label={label+" viewport"} value={viewport} onChange={onViewportChange} wheelZoom className="di-node-graph-viewport">
      <div ref={stage} className="di-node-graph-stage" style={canvasStyle} aria-describedby={helpId} data-resizing={pendingResize||undefined}>
        <svg className="di-node-graph-wires" width={w} height={h} aria-hidden="true">
          {edges.map(edge=>{
            const from=portAt(edge.from,"output"),to=portAt(edge.to,"input");if(!from||!to)return null;
            const curve=nodeGraphWire(from,to),selected=selectedEdgeId===edge.id;
            return <g key={edgeIdentity(edge)}>
              <path d={curve} className="di-node-graph-wire" data-selected={selected||undefined}/>
              {(onSelectEdge||onDisconnect)&&<path d={curve} className="di-node-graph-wire-hit" data-panzoom-interactive=""
                onPointerDown={e=>{startEdgePress(e,edge,"curve");if(e.button===0&&!e.altKey)e.stopPropagation();}}
                onPointerCancel={()=>{wirePress.current=null;}} onClick={e=>{if(acceptEdgeClick(e,edge,"curve"))selectWire(edge.id);}}/>}
            </g>;
          })}
          {shownPreview&&preview&&<path className="di-node-graph-wire di-node-graph-preview" d={nodeGraphWire(shownPreview,
            preview.target?portAt(preview.target,"input")??preview.point:preview.point)}
            data-valid={preview.target&&eligibility.has(nodeGraphRefKey(preview.target))||undefined}/>}
        </svg>
        {(onSelectEdge||onDisconnect)&&edges.map(edge=>{
          const from=portAt(edge.from,"output"),to=portAt(edge.to,"input");if(!from||!to)return null;
          const opened=actionEdge===edge.id&&!!onDisconnect;
          const description=describeRef(nodes,edge.from)+" to "+describeRef(nodes,edge.to);
          // Symmetric cubic control offsets make this the actual t=.5 midpoint.
          return <div key={edgeIdentity(edge)} className="di-node-graph-wire-action"
            style={{left:(from.x+to.x)/2,top:(from.y+to.y)/2,zIndex:1}} data-open={opened||undefined} data-panzoom-interactive="">
            <button type="button" className="di-node-graph-wire-midpoint" aria-label={"Wire actions: "+description}
              aria-expanded={onDisconnect?opened:undefined} aria-pressed={!onDisconnect?selectedEdgeId===edge.id:undefined}
              onPointerDown={e=>startEdgePress(e,edge,"midpoint")} onPointerCancel={()=>{wirePress.current=null;}}
              onClick={e=>{if(acceptEdgeClick(e,edge,"midpoint"))selectWire(edge.id,true);}}>⋯</button>
            {opened&&<button type="button" className="di-node-graph-wire-disconnect" aria-label={"Remove wire "+description}
              onPointerDown={e=>startEdgePress(e,edge,"canvas-disconnect")}
              onPointerCancel={()=>{wirePress.current=null;}}
              onKeyDown={e=>{if(e.key==="Escape"){e.preventDefault();e.stopPropagation();setWireAction(null);wirePress.current=null;
                e.currentTarget.parentElement?.querySelector<HTMLButtonElement>(".di-node-graph-wire-midpoint")?.focus();}}}
              onClick={e=>disconnectButton(e,edge,"canvas-disconnect")}>Disconnect</button>}
          </div>;
        })}
        {[...placed.values()].map(n=>{
          const node=shown(n),size=nodeGraphSize(node),selected=selectedNodeId===node.id;
          return <article key={node.id} className="di-node-graph-node" aria-label={node.label} data-panzoom-interactive=""
            data-selected={selected||undefined} style={{left:node.x,top:node.y,width:size.width,height:size.height,zIndex:selected?3:2}}>
            <button type="button" className="di-node-graph-header" aria-label={"Select or move "+node.label}
              aria-pressed={selected} onClick={e=>{if(e.altKey||e.ctrlKey||e.metaKey)return;if(e.detail>0&&suppressClick.current===node.id){suppressClick.current=null;return;}onSelectNode?.(node.id);}}
              onKeyDown={e=>headerKey(e,node)} onPointerDown={e=>startLayout(e,node,"move")}
              onLostPointerCapture={e=>endLayout(e,false)}>{node.label}</button>
            <div className="di-node-graph-ports" style={{height:size.rows*nodeGraphMetrics.row}}>
              <div className="di-node-graph-port-column" role="group" aria-label={node.label+" inputs"}>{node.inputs.map(p=>renderPort(node,p,"input"))}</div>
              <div className="di-node-graph-port-column" role="group" aria-label={node.label+" outputs"}>{node.outputs.map(p=>renderPort(node,p,"output"))}</div>
            </div>
            {size.bodyHeight>0&&<div className="di-node-graph-body" style={{height:size.bodyHeight}} data-panzoom-interactive="">{renderBody?.(node)}</div>}
            <div className="di-node-graph-footer" aria-hidden="true"/>
            {onResize&&(["nw","ne","sw","se"] as const).map(corner=><button type="button" key={corner} className="di-node-graph-resize" data-corner={corner}
              aria-label={"Resize "+node.label+" from "+({nw:"top left",ne:"top right",sw:"bottom left",se:"bottom right"}[corner])+" corner"}
              onKeyDown={e=>resizeKey(e,node,corner)} onPointerDown={e=>startLayout(e,node,"resize",corner)}
              onLostPointerCapture={lostLayoutCapture}><span aria-hidden="true"/></button>)}
          </article>;
        })}
      </div>
    </PanZoomViewport>
    {edges.length>0&&<details className="di-node-graph-connections"><summary>Connections ({edges.length})</summary>
      <ul>{edges.map(edge=><li key={edgeIdentity(edge)}>
        <span>{describeRef(nodes,edge.from)} to {describeRef(nodes,edge.to)}</span>
        {onSelectEdge&&<button type="button" aria-pressed={selectedEdgeId===edge.id}
          onPointerDown={e=>startEdgePress(e,edge,"list-select")} onPointerCancel={()=>{wirePress.current=null;}}
          onClick={e=>{if(acceptEdgeClick(e,edge,"list-select"))onSelectEdge(edge.id);}}>Select wire</button>}
        {onDisconnect&&<button type="button" aria-label={"Disconnect "+describeRef(nodes,edge.from)+" to "+describeRef(nodes,edge.to)}
          onPointerDown={e=>startEdgePress(e,edge,"list-disconnect")} onPointerCancel={()=>{wirePress.current=null;}}
          onClick={e=>disconnectButton(e,edge,"list-disconnect")}>Disconnect</button>}
      </li>)}</ul></details>}
  </section>;
}