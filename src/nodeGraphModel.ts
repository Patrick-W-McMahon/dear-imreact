/** Pure, caller-owned graph model. No execution, persistence, ID allocation or implicit mutation. */
export interface NodeGraphPort {
  id:string; label:string; type:string;
  /** Per-port capacity (0–4096). Default: one input, multiple output connections.
   * Inputs can opt into fan-in by explicitly specifying a capacity greater than one. */
  maxConnections?:number;
}
export interface NodeGraphNode {
  id:string; label:string; x:number; y:number;
  width?:number; height?:number; /** Optional initial body height if height is omitted. */ bodyHeight?:number;
  inputs:readonly NodeGraphPort[]; outputs:readonly NodeGraphPort[];
}
export interface NodeGraphPortRef { nodeId:string; portId:string }
export interface NodeGraphConnection { from:NodeGraphPortRef; to:NodeGraphPortRef }
export interface NodeGraphEdge extends NodeGraphConnection { id:string }
export interface NodeGraphPoint { x:number; y:number }
export interface NodeGraphRect extends NodeGraphPoint { width:number; height:number }
export type NodeGraphCorner="nw"|"ne"|"sw"|"se";
export type NodeGraphEditInput="pointer"|"keyboard";
export type NodeGraphResult =
  | {ok:true; connection:NodeGraphConnection; replaceEdgeIds:readonly string[]}
  | {ok:false; reason:string};
export const nodeGraphMetrics={header:34,row:28,footer:16,minWidth:180,maxWidth:560,maxBodyHeight:320} as const;
const finite=(x:unknown):x is number=>typeof x==="number"&&Number.isFinite(x);
const safeId=(x:unknown):x is string=>typeof x==="string"&&x.trim().length>0&&x.length<=128&&!/[\x00-\x1f\x7f]/.test(x);
const safeType=(x:unknown):x is string=>safeId(x)&&x.length<=64;
const clamp=(n:number,lo:number,hi:number)=>Math.max(lo,Math.min(Math.max(lo,hi),n));
export function nodeGraphRefKey(ref:NodeGraphPortRef){return JSON.stringify([ref.nodeId,ref.portId]);}
export function nodeGraphRefEqual(a:NodeGraphPortRef,b:NodeGraphPortRef){return a.nodeId===b.nodeId&&a.portId===b.portId;}
type IndexedPort={port:NodeGraphPort;direction:"input"|"output";index:number};
type GraphIndex={ports:Map<string,IndexedPort>;issues:string[];counts:Map<string,number>;incoming:Map<string,string[]>;links:Set<string>};
function indexGraph(nodes:readonly NodeGraphNode[],edges:readonly NodeGraphEdge[]):GraphIndex {
  const ports=new Map<string,IndexedPort>(),issues:string[]=[];
  const nodeIds=new Set<string>(),edgeIds=new Set<string>(),links=new Set<string>(),counts=new Map<string,number>(),incoming=new Map<string,string[]>();
  const result={ports,issues,counts,incoming,links};
  if(!Array.isArray(nodes)||!Array.isArray(edges))return {...result,issues:["Nodes and edges must be arrays."]};
  if(nodes.length>256||edges.length>4096)return {...result,issues:["Graph exceeds the editor limit (256 nodes, 4096 edges)."]};
  for(const node of nodes){
    if(!node||typeof node!=="object"||!safeId(node.id)||nodeIds.has(node.id)){issues.push("Node ID is empty, invalid or duplicated.");continue;}
    nodeIds.add(node.id);
    if(!finite(node.x)||!finite(node.y)||!safeId(node.label)||(node.width!==undefined&&!finite(node.width))||
        (node.height!==undefined&&!finite(node.height))||(node.bodyHeight!==undefined&&!finite(node.bodyHeight)))issues.push("Invalid node geometry or label: "+node.id);
    if(!Array.isArray(node.inputs)||!Array.isArray(node.outputs)){issues.push("Invalid port lists: "+node.id);continue;}
    if(node.inputs.length>32||node.outputs.length>32){issues.push("Node has too many ports: "+node.id);continue;}
    for(const direction of ["input","output"] as const){
      const list:readonly NodeGraphPort[]=direction==="input"?node.inputs:node.outputs;
      list.forEach((port,index)=>{
        if(!port||typeof port!=="object"||!safeId(port.id)||!safeId(port.label)||!safeType(port.type)||
           (port.maxConnections!==undefined&&(!Number.isInteger(port.maxConnections)||port.maxConnections<0||port.maxConnections>4096))){
          issues.push("Invalid port in node: "+node.id);return;
        }
        const key=nodeGraphRefKey({nodeId:node.id,portId:port.id});
        if(ports.has(key)){issues.push("Duplicate port ID in node: "+node.id);return;}
        ports.set(key,{port,direction,index});
      });
    }
  }
  for(const edge of edges){
    if(!edge||typeof edge!=="object"||!safeId(edge.id)||edgeIds.has(edge.id)){issues.push("Edge ID is empty, invalid or duplicated.");continue;}
    edgeIds.add(edge.id);
    if(!edge.from||!edge.to||!safeId(edge.from.nodeId)||!safeId(edge.from.portId)||!safeId(edge.to.nodeId)||!safeId(edge.to.portId)){
      issues.push("Invalid endpoint: "+edge.id);continue;
    }
    const a=nodeGraphRefKey(edge.from),b=nodeGraphRefKey(edge.to),fp=ports.get(a),tp=ports.get(b),pair=JSON.stringify([a,b]);
    if(!fp||!tp){issues.push("Dangling edge: "+edge.id);continue;}
    if(fp.direction!=="output"||tp.direction!=="input"){issues.push("Wire direction must be output to input: "+edge.id);continue;}
    if(edge.from.nodeId===edge.to.nodeId){issues.push("Self connection is not supported: "+edge.id);continue;}
    if(fp.port.type!==tp.port.type){issues.push("Incompatible port types: "+edge.id);continue;}
    if(links.has(pair)){issues.push("Duplicate connection: "+edge.id);continue;}
    links.add(pair);
    const ids=incoming.get(b);if(ids)ids.push(edge.id);else incoming.set(b,[edge.id]);
    counts.set(a,(counts.get(a)??0)+1);counts.set(b,(counts.get(b)??0)+1);
  }
  for(const [key,count] of counts){
    const p=ports.get(key)!;
    if(count>capacity(p))issues.push("Port capacity exceeded: "+p.port.label);
  }
  return result;
}
function capacity(p:IndexedPort){return p.port.maxConnections??(p.direction==="input"?1:Infinity);}
export function validateNodeGraph(nodes:readonly NodeGraphNode[],edges:readonly NodeGraphEdge[]):readonly string[]{
  return indexGraph(nodes,edges).issues;
}
/** Replacement is explicit, and only permitted for one already occupied single-input port. */
export function proposeNodeGraphConnection(nodes:readonly NodeGraphNode[],edges:readonly NodeGraphEdge[],
  from:NodeGraphPortRef,to:NodeGraphPortRef,replace=false):NodeGraphResult{
  return createNodeGraphValidator(nodes,edges).propose(from,to,replace);
}
/** Build once for one immutable controlled graph revision; proposed links are O(1). */
export function createNodeGraphValidator(nodes:readonly NodeGraphNode[],edges:readonly NodeGraphEdge[]){
  const index=indexGraph(nodes,edges);
  function propose(from:NodeGraphPortRef,to:NodeGraphPortRef,replace=false):NodeGraphResult{
  const fail=(reason:string):NodeGraphResult=>({ok:false,reason});
  if(index.issues.length)return fail("Fix the graph's invalid data first.");
  if(!from||!to||!safeId(from.nodeId)||!safeId(from.portId)||!safeId(to.nodeId)||!safeId(to.portId))return fail("Invalid connection endpoint.");
  const output=index.ports.get(nodeGraphRefKey(from)),input=index.ports.get(nodeGraphRefKey(to));
  if(!output||!input)return fail("This port is no longer available.");
  if(output.direction!=="output"||input.direction!=="input")return fail("Choose an output and then an input.");
  if(from.nodeId===to.nodeId)return fail("Connections within one node are not supported.");
  if(output.port.type!==input.port.type)return fail("The port types do not match.");
  const a=nodeGraphRefKey(from),b=nodeGraphRefKey(to);
  if(index.links.has(JSON.stringify([a,b])))return fail("That connection already exists.");
  const outgoing=index.counts.get(a)??0;
  const incoming=index.incoming.get(b)??[];
  if(outgoing>=capacity(output))return fail("The output has reached its connection limit.");
  let replaceEdgeIds:readonly string[]=[];
  if(incoming.length>=capacity(input)){
    if(capacity(input)!==1||incoming.length!==1)return fail("The input has reached its connection limit.");
    if(!replace)return fail("The input is full. Shift-activate to replace a single existing wire.");
    replaceEdgeIds=[incoming[0]];
  }
  return {ok:true,connection:{from:{...from},to:{...to}},replaceEdgeIds};
}
  return {issues:index.issues as readonly string[],propose};
}
/** Conservative semantic snapshot for gesture validity, not an identity comparison. */
export function nodeGraphGestureSnapshot(nodes:readonly NodeGraphNode[], edges:readonly NodeGraphEdge[],w:number,h:number,grid:number):string{
  const ports=(ps:readonly NodeGraphPort[])=>ps.map(p=>[p.id,p.label,p.type,p.maxConnections??null]);
  return JSON.stringify([w,h,grid,nodes.map(n=>[n.id,n.label,n.x,n.y,n.width??null,n.height??null,n.bodyHeight??null,ports(n.inputs),ports(n.outputs)]),edges.map(e=>[e.id,e.from.nodeId,e.from.portId,e.to.nodeId,e.to.portId])]);
}
export function nodeGraphSize(node:NodeGraphNode){
  const m=nodeGraphMetrics;
  const width=clamp(finite(node.width)?node.width:220,m.minWidth,m.maxWidth);
  const rows=Math.max(1,node.inputs.length,node.outputs.length);
  const minHeight=m.header+rows*m.row+m.footer;
  const bodyHeight=clamp(finite(node.height)?node.height-minHeight:finite(node.bodyHeight)?node.bodyHeight:0,0,m.maxBodyHeight);
  return {width,height:minHeight+bodyHeight,rows,bodyHeight,minHeight};
}
export function placeNodeGraphNode(node:NodeGraphNode,canvasWidth:number,canvasHeight:number,grid=0):NodeGraphNode{
  const size=nodeGraphSize(node),spacing=clamp(finite(grid)?grid:0,0,256);
  const snap=(v:number)=>spacing?Math.round(v/spacing)*spacing:v; const cw=finite(canvasWidth)?Math.max(0,canvasWidth):size.width,ch=finite(canvasHeight)?Math.max(0,canvasHeight):size.height;
  return {...node,x:clamp(snap(finite(node.x)?node.x:0),0,Math.max(0,cw-size.width)),
    y:clamp(snap(finite(node.y)?node.y:0),0,Math.max(0,ch-size.height)),width:size.width,height:size.height};
}
/** Resize a controlled rectangle from one corner, keeping the opposite corner fixed. */
export function resizeNodeGraphNode(node:NodeGraphNode,corner:NodeGraphCorner,delta:NodeGraphPoint,
  canvasWidth:number,canvasHeight:number):NodeGraphRect{
  const n=placeNodeGraphNode(node,canvasWidth,canvasHeight),size=nodeGraphSize(n);
  const right=n.x+size.width,bottom=n.y+size.height;
  const west=corner==="nw"||corner==="sw",north=corner==="nw"||corner==="ne";
  const dx=finite(delta.x)?delta.x:0,dy=finite(delta.y)?delta.y:0;
  const cw=finite(canvasWidth)?Math.max(0,canvasWidth):right,ch=finite(canvasHeight)?Math.max(0,canvasHeight):bottom;
  const width=clamp(size.width+(west?-dx:dx),nodeGraphMetrics.minWidth,
    Math.min(nodeGraphMetrics.maxWidth,west?right:cw-n.x));
  const height=clamp(size.height+(north?-dy:dy),size.minHeight,
    Math.min(size.minHeight+nodeGraphMetrics.maxBodyHeight,north?bottom:ch-n.y));
  return {x:west?right-width:n.x,y:north?bottom-height:n.y,width,height};
}
/** Header and rows have fixed logical height; optional body below never shifts the port anchors. */
export function nodeGraphAnchor(node:NodeGraphNode,portId:string,direction:"input"|"output"):NodeGraphPoint|undefined{
  const index=(direction==="input"?node.inputs:node.outputs).findIndex(p=>p.id===portId);
  if(index<0)return;
  const size=nodeGraphSize(node);
  return {x:node.x+(direction==="output"?size.width:0),y:node.y+nodeGraphMetrics.header+(index+.5)*nodeGraphMetrics.row};
}
export function nodeGraphWire(from:NodeGraphPoint,to:NodeGraphPoint){
  const dx=Math.min(240,Math.max(32,Math.abs(to.x-from.x)*.5));
  return "M "+from.x+" "+from.y+" C "+(from.x+dx)+" "+from.y+", "+(to.x-dx)+" "+to.y+", "+to.x+" "+to.y;
}