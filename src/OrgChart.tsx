import {useEffect,useMemo,useRef,useState,type ReactNode} from "react";
import {layoutOrgChart,type OrgChartNode} from "./orgChartLayout.js";
import {PanZoomViewport,type ViewportTransform} from "./PanZoomViewport.js";

export interface OrgChartProps<T extends OrgChartNode=OrgChartNode> {
  label:string;
  nodes:readonly T[];
  selectedId?:string;
  onSelect?:(id:string)=>void;
  onActivate?:(id:string)=>void;
  collapsedIds?:readonly string[];
  defaultCollapsedIds?:readonly string[];
  onCollapsedChange?:(ids:readonly string[])=>void;
  viewport?:ViewportTransform;
  onViewportChange?:(view:ViewportTransform)=>void;
  /** Optional contents of the node; keep controls outside this render slot. */
  renderNode?:(node:T)=>ReactNode;
  className?:string;
  nodeWidth?:number;
  nodeHeight?:number;
  emptyMessage?:string;
}

export function OrgChart<T extends OrgChartNode>({
  label,nodes,selectedId,onSelect,onActivate,collapsedIds,defaultCollapsedIds,onCollapsedChange,viewport,onViewportChange,renderNode,className,nodeWidth,nodeHeight,emptyMessage="No people or teams to display.",
}:OrgChartProps<T>){
  const [collapsed,setCollapsed]=useState<readonly string[]>(()=>defaultCollapsedIds??[]);
  const [camera,setCamera]=useState<ViewportTransform>();
  const [width,setWidth]=useState(0);
  const outer=useRef<HTMLDivElement>(null);
  const effective=collapsedIds??collapsed;
  const graph=useMemo(()=>{try{return layoutOrgChart(nodes,new Set(effective),{nodeWidth,nodeHeight});}catch{return null;}},[nodes,effective,nodeWidth,nodeHeight]);
  useEffect(()=>{
    const host=outer.current;
    if(!host)return;
    const measure=()=>setWidth(host.clientWidth);
    measure();
    if(typeof ResizeObserver==="undefined")return;
    const observer=new ResizeObserver(measure);
    observer.observe(host);
    return ()=>observer.disconnect();
  },[]);
  const zoom=graph&&width?Math.max(.15,Math.min(1,(width-2)/graph.width)):1;
  const baseline={x:graph&&width?Math.max(0,(width-graph.width*zoom)/2):0,y:0,zoom};
  const selectedEdges=new Set(graph?.edges.filter(e=>e.from===selectedId||e.to===selectedId).map(e=>e.to));
  function toggle(id:string){
    const next=new Set(effective);
    if(next.has(id))next.delete(id);else next.add(id);
    const entries=[...next];
    if(collapsedIds===undefined)setCollapsed(entries);
    onCollapsedChange?.(entries);
  }
  return <div ref={outer} className={["di-org-chart",className].filter(Boolean).join(" ")}>
    {!graph?<p role="alert">The organization chart is unavailable. Check the supplied entries.</p>:!graph.nodes.length?<p>{emptyMessage}</p>:<>
      {!!graph.recoveredCycles&&<p className="di-org-warning" role="status">A circular reporting line was omitted. All teams are still shown.</p>}
      <PanZoomViewport label={label} value={viewport??camera??baseline} defaultValue={baseline}
        onChange={next=>{if(viewport===undefined)setCamera(next);onViewportChange?.(next);}} minZoom={.15}>
        <div className="di-org-canvas" role="group" aria-label={label+" reporting lines"} style={{width:graph.width,height:graph.height}}>
          <svg width={graph.width} height={graph.height} className="di-org-connections" aria-hidden="true">
            {graph.edges.map(edge=><path key={edge.to} d={edge.path} data-highlight={selectedEdges.has(edge.to)||undefined}/>)}
          </svg>
          {graph.nodes.map(({node,parent,x,y,reports,collapsed})=>{
            const selected=selectedId===node.id, name=node.detail?node.label+", "+node.detail:node.label;
            const description=parent?"Reports to "+parent.label:"Top-level entry";
            const contents=renderNode?renderNode(node):<><strong>{node.label}</strong>{node.detail&&<small>{node.detail}</small>}</>;
            return <div className="di-org-node" key={node.id} data-tone={node.tone??"neutral"} data-selected={selected||undefined}
              style={{left:x,top:y,width:graph.nodeWidth,height:graph.nodeHeight}}>
              {onSelect||onActivate?<button type="button" className="di-org-body" title={name} aria-label={name} aria-description={description} aria-pressed={onSelect?selected:undefined}
                onClick={()=>{onSelect?.(node.id);onActivate?.(node.id);}}>{contents}</button>
                :<div className="di-org-body" title={name} aria-label={name} aria-description={description}>{contents}</div>}
              {reports>0&&<button type="button" className="di-org-collapse" aria-expanded={!collapsed}
                aria-label={(collapsed?"Expand ":"Collapse ")+node.label+" reports"} title={reports+" direct "+(reports===1?"report":"reports")}
                onClick={()=>toggle(node.id)}>{collapsed?"+":"−"}</button>}
            </div>;
          })}
        </div>
      </PanZoomViewport>
    </>}
  </div>;
}
