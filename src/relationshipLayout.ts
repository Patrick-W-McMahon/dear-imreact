/** Generalized Dashboard relationship geometry; no DOM, I/O, or Skynet actions. */
export type GraphTone = "neutral" | "accent" | "positive" | "warning" | "danger";
export type RelationshipNode = {id:string; label:string; detail?:string; level?:number; tone?:GraphTone};
export type RelationshipEdge = {from:string; to:string};
export type GraphGeometry = {width?:number; gap?:number};
type Placed = RelationshipNode & {parent?:string; children:Placed[]; level:number; slot:number; x:number; y:number};
export const MAX_RELATIONSHIP_NODES=500;
const limit=(x:number,min:number,max:number)=>Math.max(min,Math.min(x,max));
export function layoutRelationships(input:readonly RelationshipNode[], edges:readonly RelationshipEdge[], style:GraphGeometry={}) {
  if(input.length>MAX_RELATIONSHIP_NODES||edges.length>MAX_RELATIONSHIP_NODES)throw Error("This map exceeds 500 nodes or links.");
  const nodes=new Map<string,Placed>();
  for(const n of input){
    if(typeof n.id!=="string"||!n.id||n.id.length>160||nodes.has(n.id))throw Error("Invalid or duplicate map node ID.");
    if(typeof n.label!=="string"||n.label.length>1024||n.detail!=null&&(typeof n.detail!=="string"||n.detail.length>2048))throw Error("Invalid map label.");
    nodes.set(n.id,{...n,children:[],level:0,slot:0,x:0,y:0});
  }
  for(const e of edges){
    const p=nodes.get(e.from),c=nodes.get(e.to);
    if(!p||!c)throw Error("A relationship points outside this map.");
    if(c.parent)throw Error("A relationship node can have only one parent.");
    c.parent=p.id;p.children.push(c);
  }
  const active=new Set<string>(), done=new Set<string>();let slot=0;
  function place(node:Placed,depth=0) {
    if(active.has(node.id))throw Error("The relationship data contains a cycle.");
    if(done.has(node.id))return;
    if(depth>50)throw Error("The relationship data is too deeply nested.");
    active.add(node.id);
    const level=inputById.get(node.id)?.level;
    node.level=limit(Math.floor(typeof level==="number"&&Number.isFinite(level)?level:depth),0,12);
    node.children.forEach(c=>place(c,depth+1));
    node.slot=node.children.length?node.children.reduce((sum,c)=>sum+c.slot,0)/node.children.length:slot++;
    active.delete(node.id);done.add(node.id);
  }
  const inputById=new Map(input.map(n=>[n.id,n]));
  for(const n of nodes.values())if(!n.parent)place(n);
  for(const n of nodes.values())if(!done.has(n.id))place(n);
  const nodeWidth=limit(Number.isFinite(style.width)?style.width!:230,140,320);
  const gap=limit(Number.isFinite(style.gap)?style.gap!:46,12,80);
  const nodeHeight=36,step=nodeWidth+70,ordered=[...nodes.values()];
  const width=Math.max(560,(Math.max(0,...ordered.map(n=>n.level))+1)*step),height=Math.max(90,slot*(nodeHeight+gap)+40);
  for(const n of ordered){n.x=16+n.level*step;n.y=30+n.slot*(nodeHeight+gap);}
  const curves=ordered.filter(n=>n.parent).map(n=>{
    const p=nodes.get(n.parent!)!,x=p.x+nodeWidth,y=p.y+nodeHeight/2,xx=n.x,yy=n.y+nodeHeight/2,m=(x+xx)/2;
    return {from:p.id,to:n.id,path:`M${x} ${y} C${m} ${y} ${m} ${yy} ${xx} ${yy}`};
  });
  return {width,height,step,nodeWidth,nodeHeight,nodes:ordered.map(({children:_,...n})=>n),curves};
}
export const isRelationshipActivation=(key?:string)=>key===undefined||key==="Enter"||key===" ";
