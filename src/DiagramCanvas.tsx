import {useId,useMemo,useRef,useState,type CSSProperties,type KeyboardEvent,type PointerEvent} from "react";

export interface DiagramPoint {x:number;y:number}
export interface DiagramNode extends DiagramPoint {id:string;label:string;detail?:string}
export interface DiagramEdge {id:string;from:string;to:string;label?:string}
export interface DiagramCanvasProps {
  label:string;
  nodes:readonly DiagramNode[];
  edges:readonly DiagramEdge[];
  width?:number;
  height?:number;
  selectedId?:string;
  /** Snap spacing in logical pixels. Use 0 to disable snapping. */
  grid?:number;
  onSelect?:(id:string)=>void;
  /** One change per completed drag or keyboard nudge. */
  onMove?:(id:string,position:DiagramPoint,input:"pointer"|"keyboard")=>void;
  className?:string;
}

const nodeWidth=128,nodeHeight=64;
const clamp=(value:number,limit:number)=>Number.isFinite(value)?Math.max(0,Math.min(value,limit)):0;
const size=(value:number,fallback:number,min:number)=>Number.isFinite(value)?Math.max(min,Math.min(value,4096)):fallback;
const keys:Record<string,DiagramPoint>={ArrowLeft:{x:-1,y:0},ArrowRight:{x:1,y:0},ArrowUp:{x:0,y:-1},ArrowDown:{x:0,y:1}};
type Drag={id:string;pointer:number;from:DiagramPoint;grab:DiagramPoint;moved:boolean;next:DiagramPoint};
function curve(a:DiagramNode,b:DiagramNode,reciprocal:boolean){
  const x=a.x+nodeWidth/2,y=a.y+nodeHeight/2,u=b.x+nodeWidth/2,v=b.y+nodeHeight/2;
  const dx=u-x,dy=v-y;
  if(a.id===b.id)return `M ${x+24} ${a.y} C ${x+66} ${a.y-36}, ${x-66} ${a.y-36}, ${x-24} ${a.y}`;
  if(dx===0&&dy===0)return "";
  const scale=1/Math.max(Math.abs(dx)/(nodeWidth/2),Math.abs(dy)/(nodeHeight/2));
  const sx=x+dx*scale,sy=y+dy*scale,tx=u-dx*scale,ty=v-dy*scale;
  if(!reciprocal)return `M ${sx} ${sy} L ${tx} ${ty}`;
  const length=Math.hypot(dx,dy);
  return `M ${sx} ${sy} Q ${(sx+tx)/2-dy/length*27} ${(sy+ty)/2+dx/length*27} ${tx} ${ty}`;
}

export function DiagramCanvas({label,nodes,edges,width=640,height=320,selectedId,grid=16,onSelect,onMove,className}:DiagramCanvasProps){
  const id=useId().replace(/[^a-zA-Z0-9_-]/g,"_");
  const marker="di-diagram-arrow-"+id, instructions="di-diagram-help-"+id;
  const stage=useRef<HTMLDivElement>(null);
  const drag=useRef<Drag|null>(null);
  const skipClick=useRef<string|null>(null);
  const [draft,setDraft]=useState<(DiagramPoint&{id:string})|null>(null);
  const w=size(width,640,nodeWidth),h=size(height,320,nodeHeight);
  const step=Number.isFinite(grid)?Math.max(0,Math.min(grid,256)):16;
  const placed=useMemo(()=>{
    const result=new Map<string,DiagramNode>();
    for(const node of nodes)if(node.id&&!result.has(node.id))
      result.set(node.id,{...node,x:clamp(node.x,w-nodeWidth),y:clamp(node.y,h-nodeHeight)});
    return result;
  },[nodes,w,h]);
  const connections=useMemo(()=>edges.filter(edge=>placed.has(edge.from)&&placed.has(edge.to)),[edges,placed]);
  const reverse=useMemo(()=>{
    const map=new Map<string,Set<string>>();
    for(const edge of connections){
      if(!map.has(edge.from))map.set(edge.from,new Set());
      map.get(edge.from)!.add(edge.to);
    }
    return map;
  },[connections]);
  const displayed=(node:DiagramNode):DiagramNode=>draft?.id===node.id?{...node,x:draft.x,y:draft.y}:node;

  function snapped(point:DiagramPoint){
    const round=(n:number)=>step?Math.round(n/step)*step:n;
    return {x:clamp(round(point.x),w-nodeWidth),y:clamp(round(point.y),h-nodeHeight)};
  }
  function keyboard(event:KeyboardEvent<HTMLButtonElement>,node:DiagramNode){
    if(!onMove||drag.current||event.altKey||event.ctrlKey||event.metaKey||!Object.hasOwn(keys,event.key))return;
    event.preventDefault();
    const d=keys[event.key], count=event.shiftKey?4:1;
    const nudge=(value:number,sign:number,limit:number)=>!sign?value:clamp(step
      ?((sign>0?Math.floor(value/step):Math.ceil(value/step))+sign*count)*step
      :value+sign*count*4,limit);
    const next={x:nudge(node.x,d.x,w-nodeWidth),y:nudge(node.y,d.y,h-nodeHeight)};
    if(next.x!==node.x||next.y!==node.y)onMove(node.id,next,"keyboard");
  }
  function point(event:PointerEvent<HTMLButtonElement>){
    const rect=stage.current!.getBoundingClientRect();
    return {x:event.clientX-rect.left,y:event.clientY-rect.top};
  }
  function start(event:PointerEvent<HTMLButtonElement>,node:DiagramNode){
    if(event.button!==0||drag.current||!stage.current)return;
    skipClick.current=null;
    if(!onMove)return;
    const at=point(event);
    drag.current={id:node.id,pointer:event.pointerId,from:at,grab:{x:at.x-node.x,y:at.y-node.y},moved:false,next:{x:node.x,y:node.y}};
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function move(event:PointerEvent<HTMLButtonElement>){
    const active=drag.current;
    if(!active||active.pointer!==event.pointerId||!stage.current)return;
    const at=point(event);
    if(!active.moved&&Math.hypot(at.x-active.from.x,at.y-active.from.y)<4)return;
    if(!active.moved)onSelect?.(active.id);
    active.moved=true;
    active.next=snapped({x:at.x-active.grab.x,y:at.y-active.grab.y});
    setDraft({id:active.id,...active.next});
  }
  function finish(event:PointerEvent<HTMLButtonElement>,commit:boolean){
    const active=drag.current;
    if(!active||active.pointer!==event.pointerId)return;
    drag.current=null;
    setDraft(null);
    if(active.moved)skipClick.current=active.id;
    const original=placed.get(active.id);
    if(commit&&active.moved&&original&&(active.next.x!==original.x||active.next.y!==original.y))
      onMove?.(active.id,active.next,"pointer");
  }
  const surface:CSSProperties={
    width:w,height:h,position:"relative",isolation:"isolate",backgroundColor:"var(--di-panel,var(--panel,#15222f))",
    ...(step>0?{backgroundImage:"radial-gradient(var(--di-diagram-grid,#50677b) 1px, transparent 1px)",backgroundSize:step+"px "+step+"px"}:{}),
  };
  return <section aria-label={label} className={["di-diagram-canvas",className].filter(Boolean).join(" ")}>
    {onMove&&<p id={instructions}>Drag a node or focus it and use arrow keys to move it. Hold Shift for larger steps.</p>}
    <div role="group" aria-label={label+" surface"} tabIndex={0} style={{overflow:"auto",maxWidth:"100%",border:"1px solid var(--di-border,#53657a)",borderRadius:8}}>
      <div ref={stage} style={surface}>
        <svg width={w} height={h} aria-hidden="true" style={{position:"absolute",inset:0,pointerEvents:"none",color:"var(--di-diagram-wire,var(--cyan,#8adff2))"}}>
          <defs><marker id={marker} markerWidth="9" markerHeight="8" refX="8" refY="4" orient="auto">
            <path d="M0 0L9 4L0 8Z" fill="currentColor"/>
          </marker></defs>
          {connections.map(edge=><path key={edge.id} d={curve(displayed(placed.get(edge.from)!),displayed(placed.get(edge.to)!),
            reverse.get(edge.to)?.has(edge.from)===true)}
            stroke="currentColor" strokeWidth="1.7" fill="none" markerEnd={"url(#"+marker+")"}/>)}
        </svg>
        {[...placed.values()].map(node=>{
          const shown=displayed(node),selected=selectedId===node.id;
          const style:CSSProperties={position:"absolute",left:shown.x,top:shown.y,width:nodeWidth,height:nodeHeight,
            display:"grid",placeContent:"center",gap:3,padding:6,boxSizing:"border-box",lineHeight:1.15,
            overflow:"hidden",overflowWrap:"anywhere",textAlign:"center",userSelect:"none",
            color:"var(--di-text,var(--ink,#ecf8ff))",background:"var(--di-diagram-node,#24384a)",borderRadius:8,
            border:"2px solid "+(selected?"var(--di-accent,var(--cyan,#8adff2))":"var(--di-border,#687d92)"),
            cursor:onMove?"grab":onSelect?"pointer":undefined,touchAction:onMove?"none":undefined,zIndex:selected?2:1};
          return <button type="button" key={node.id} aria-label={node.label}
            aria-describedby={[onMove?instructions:undefined,node.detail?id+"-"+encodeURIComponent(node.id):undefined].filter(Boolean).join(" ")||undefined}
            aria-pressed={onSelect||selectedId!==undefined?selected:undefined} style={style}
            onClick={event=>{if(event.detail>0&&skipClick.current===node.id){skipClick.current=null;return}onSelect?.(node.id);}}
            onKeyDown={event=>keyboard(event,node)} onPointerDown={event=>start(event,node)} onPointerMove={move}
            onPointerUp={event=>finish(event,true)} onPointerCancel={event=>finish(event,false)} onLostPointerCapture={event=>finish(event,false)}>
            <strong>{node.label}</strong>{node.detail&&<small id={id+"-"+encodeURIComponent(node.id)}>{node.detail}</small>}
          </button>;
        })}
      </div>
    </div>
    {connections.length>0&&<details><summary>Connections ({connections.length})</summary><ul>
      {connections.map(edge=><li key={edge.id}>{placed.get(edge.from)?.label+" to "+placed.get(edge.to)?.label}{edge.label?": "+edge.label:""}</li>)}
    </ul></details>}
  </section>;
}
