import type {GraphTone} from "./relationshipLayout.js";

export interface OrgChartNode {
  id: string;
  parentId?: string | null;
  label: string;
  detail?: string;
  tone?: GraphTone;
}

export const MAX_ORG_CHART_NODES = 500;
type OrgChartGeometry = {nodeWidth?:number; nodeHeight?:number};
const bound=(n:number|undefined,min:number,max:number,fallback:number)=>n===undefined||!Number.isFinite(n)?fallback:Math.max(min,Math.min(max,n));

/** Normalize only supplied records. Orphans become roots; cut one stable edge per cycle. */
export function layoutOrgChart<T extends OrgChartNode>(source:readonly T[], collapsed:ReadonlySet<string>=new Set(), geometry:OrgChartGeometry={}) {
  if(source.length>MAX_ORG_CHART_NODES)throw new RangeError("The organization chart exceeds 500 entries.");
  const input=new Map<string,T>(), order=new Map<string,number>();
  for(const node of source){
    if(!node||typeof node.id!=="string"||!node.id||node.id.length>160||input.has(node.id))throw new TypeError("Invalid or duplicate organization chart ID.");
    if(typeof node.label!=="string"||node.label.length>1024||node.detail!=null&&(typeof node.detail!=="string"||node.detail.length>2048)||
      node.parentId!=null&&(typeof node.parentId!=="string"||node.parentId.length>160))throw new TypeError("Invalid organization chart node.");
    order.set(node.id,input.size);input.set(node.id,node);
  }
  const parent=new Map<string,string>();
  let missingParents=0, recoveredCycles=0;
  for(const n of input.values())if(n.parentId){
    if(input.has(n.parentId))parent.set(n.id,n.parentId);
    else missingParents++;
  }
  const complete=new Set<string>();
  for(const start of input.keys()){
    const path:string[]=[], seen=new Map<string,number>();
    let current:string|undefined=start;
    while(current!==undefined&&!complete.has(current)){
      const old=seen.get(current);
      if(old!==undefined){
        const cut=path.slice(old).reduce((first,next)=>order.get(first)!<order.get(next)!?first:next);
        parent.delete(cut);recoveredCycles++;break;
      }
      seen.set(current,path.length);path.push(current);current=parent.get(current);
    }
    for(const id of path)complete.add(id);
  }
  const roots:string[]=[], reporting=new Map<string,string[]>();
  for(const id of input.keys()){
    const pid=parent.get(id);
    if(pid===undefined){roots.push(id);continue;}
    const peers=reporting.get(pid)??[];peers.push(id);reporting.set(pid,peers);
  }
  const nodeWidth=bound(geometry.nodeWidth,140,420,196),nodeHeight=bound(geometry.nodeHeight,52,220,72);
  const gap=24,rowStep=nodeHeight+56,pad=16;
  const visible:{id:string;level:number}[]=[], stack=roots.slice().reverse().map(id=>({id,level:0}));
  const kids=(id:string)=>collapsed.has(id)?[]:reporting.get(id)??[];
  while(stack.length){
    const next=stack.pop()!;visible.push(next);
    for(const id of kids(next.id).slice().reverse())stack.push({id,level:next.level+1});
  }
  const breadth=new Map<string,number>();
  for(let i=visible.length-1;i>=0;i--){
    const id=visible[i].id, children=kids(id);
    breadth.set(id,Math.max(nodeWidth,children.reduce((sum,c)=>sum+breadth.get(c)!,0)+Math.max(0,children.length-1)*gap));
  }
  const offset=new Map<string,number>(), placed=new Map<string,{x:number;y:number}>();
  let nextRoot=pad;
  for(const id of roots){offset.set(id,nextRoot);nextRoot+=breadth.get(id)!+gap;}
  const nodes=visible.map(({id,level})=>{
    const children=kids(id), width=breadth.get(id)!, left=offset.get(id)!;
    const childrenWidth=children.reduce((sum,c)=>sum+breadth.get(c)!,0)+Math.max(0,children.length-1)*gap;
    let cursor=left+(width-childrenWidth)/2;
    for(const child of children){offset.set(child,cursor);cursor+=breadth.get(child)!+gap;}
    const x=left+(width-nodeWidth)/2, y=pad+level*rowStep;
    placed.set(id,{x,y});
    return {node:input.get(id)!,parent:parent.has(id)?input.get(parent.get(id)!):undefined,x,y,level,reports:reporting.get(id)?.length??0,collapsed:collapsed.has(id)&&reporting.has(id)};
  });
  const edges=nodes.flatMap(({node,x,y})=>{
    const pid=parent.get(node.id),p=pid===undefined?undefined:placed.get(pid);
    if(!p||pid===undefined)return [];
    const from=p.x+nodeWidth/2, to=x+nodeWidth/2, top=p.y+nodeHeight, mid=(top+y)/2;
    return [{from:pid,to:node.id,path:`M${from} ${top}V${mid}H${to}V${y}`}];
  });
  return {nodes,edges,roots,missingParents,recoveredCycles,nodeWidth,nodeHeight,
    width:Math.max(nodeWidth+pad*2,nextRoot-gap+pad),
    height:visible.length?Math.max(...nodes.map(n=>n.y))+nodeHeight+pad:nodeHeight+pad*2};
}
