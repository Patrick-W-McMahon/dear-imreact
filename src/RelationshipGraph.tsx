import {useMemo, useState} from "react";
import {PanZoomViewport, type ViewportTransform} from "./PanZoomViewport.js";
import {layoutRelationships, isRelationshipActivation, type GraphGeometry, type RelationshipNode, type RelationshipEdge} from "./relationshipLayout.js";

export interface RelationshipGraphProps {
  label: string;
  nodes: readonly RelationshipNode[];
  edges: readonly RelationshipEdge[];
  columns?: readonly string[];
  geometry?: GraphGeometry;
  selectedId?: string;
  onSelect?: (id:string)=>void;
  onActivate?: (id:string)=>void;
  viewport?: ViewportTransform;
  onViewportChange?: (value:ViewportTransform)=>void;
  fit?: boolean;
  emptyMessage?: string;
}
/** Rendering only. Never accepts routes, tokens, HTML, workspace identities, or command objects. */
export function RelationshipGraph({label,nodes,edges,columns=[],geometry,selectedId,onSelect,onActivate,viewport,onViewportChange,fit=true,emptyMessage="No relationships to display."}:RelationshipGraphProps){
  const [focused,setFocused]=useState<string>();
  const [hovered,setHovered]=useState<string>();
  const graph=useMemo(()=>{try{return layoutRelationships(nodes,edges,geometry);}catch{return null;}},[nodes,edges,geometry]);
  if(!graph)return <p role="alert">The relationship map is unavailable.</p>;
  if(!graph.nodes.length)return <p>{emptyMessage}</p>;
  const hot=hovered??focused??selectedId;
  const neighbors=new Set(hot?[hot]:[]);
  for(const e of graph.curves){if(e.from===hot)neighbors.add(e.to);if(e.to===hot)neighbors.add(e.from);}
  const interactive=!!(onSelect||onActivate);
  const activate=(id:string,key?:string)=>{
    if(!isRelationshipActivation(key))return false;
    onSelect?.(id);onActivate?.(id);return true;
  };
  const clip=(s:string,n:number)=>s.length>n?s.slice(0,n-2)+"…":s;
  return <PanZoomViewport label={label} value={viewport} onChange={onViewportChange} className={fit?"di-relationship di-relationship-fit":"di-relationship"}>
    <svg viewBox={`0 0 ${graph.width} ${graph.height}`} width={graph.width} height={graph.height}
      style={fit?{width:`clamp(${graph.width*.9}px, 100%, ${graph.width}px)`,height:"auto"}:undefined} role="group" aria-label={label}>
    {columns.slice(0,13).map((title,i)=><text key={i} x={16+i*graph.step} y={16} className="di-relationship-column">{title}</text>)}
    {graph.curves.map(e=><path key={e.to} d={e.path} className="di-relationship-edge" data-hot={e.from===hot||e.to===hot||undefined} aria-hidden="true"/>)}
    {graph.nodes.map(n=><g key={n.id} role={interactive?"button":"group"} tabIndex={interactive?0:undefined}
        aria-label={n.detail?n.label+", "+n.detail:n.label} aria-pressed={onSelect?n.id===selectedId:undefined}
        data-selected={n.id===selectedId||undefined} data-hot={neighbors.has(n.id)||undefined} data-tone={n.tone||"neutral"}
        data-panzoom-interactive={interactive||undefined} className="di-relationship-node" transform={`translate(${n.x},${n.y})`}
        onClick={interactive?()=>{activate(n.id);}:undefined}
        onKeyDown={interactive?e=>{if(!e.repeat&&isRelationshipActivation(e.key)){e.preventDefault();activate(n.id,e.key);}}:undefined}
        onMouseEnter={()=>setHovered(n.id)} onMouseLeave={()=>setHovered(undefined)}
        onFocus={()=>setFocused(n.id)} onBlur={()=>setFocused(undefined)}>
      <title>{n.label}{n.detail?" · "+n.detail:""}</title>
      <rect width={graph.nodeWidth} height={graph.nodeHeight} rx={4}/>
      <rect className="di-relationship-pin" width={3} height={graph.nodeHeight}/>
      <text x={14} y={15}>{clip(n.label,28)}</text>
      <text x={14} y={29} className="di-relationship-detail">{clip(n.detail||"",34)}</text>
    </g>)}
    </svg>
  </PanZoomViewport>;
}
