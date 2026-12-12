export interface Stack { readonly kind: "stack"; readonly id: string; readonly tabs: readonly string[]; readonly active: string }
export interface Split { readonly kind: "split"; readonly id: string; readonly axis: "horizontal" | "vertical"; readonly ratio: number; readonly first: Layout; readonly second: Layout }
export type Layout = Stack | Split;
export type Edge = "left" | "right" | "top" | "bottom" | "center";
export const stack = (id: string, tabs: readonly string[], active = tabs[0]): Stack => {
  if (!tabs.length || !tabs.includes(active) || new Set(tabs).size !== tabs.length) throw new Error("Invalid dock stack");
  return { kind: "stack", id, tabs: [...tabs], active };
};
export function findStack(node: Layout, id: string): Stack | undefined {
  return node.kind === "stack" ? (node.id === id ? node : undefined) : findStack(node.first, id) ?? findStack(node.second, id);
}
function hasId(node: Layout, id: string): boolean {
  return node.id === id || (node.kind === "split" && (hasId(node.first,id) || hasId(node.second,id)));
}
function edit(node: Layout, action: (node: Layout) => Layout | null): Layout | null {
  const changed = action(node);
  if (changed !== node || node.kind === "stack") return changed;
  const first = edit(node.first, action), second = edit(node.second, action);
  if (!first || !second) return first ?? second;
  return first === node.first && second === node.second ? node : {...node,first,second};
}
export function selectTab(root: Layout, group: string, tab: string): Layout {
  return edit(root,n => n.kind === "stack" && n.id === group && n.tabs.includes(tab) && n.active !== tab
    ? {...n,active:tab} : n) ?? root;
}
export function moveTab(root: Layout, from: string, tab: string, to: string, edge: Edge, newId: string): Layout {
  const source = findStack(root,from), target = findStack(root,to);
  if (!source?.tabs.includes(tab) || !target || (from !== to && target.tabs.includes(tab))) return root;
  if (from === to && edge === "center") return selectTab(root,from,tab);
  if (from === to && source.tabs.length === 1) return root;
  if (edge !== "center" && (!newId || hasId(root,newId) || hasId(root,newId+":split"))) return root;
  const pruned = edit(root,n => {
    if (n !== source) return n;
    const tabs = source.tabs.filter(id => id !== tab);
    if (!tabs.length) return null;
    return {...source,tabs,active:source.active === tab ? tabs[Math.min(source.tabs.indexOf(tab),tabs.length-1)] : source.active};
  });
  if (!pruned) return root;
  return edit(pruned,n => {
    if (n.kind !== "stack" || n.id !== to) return n;
    if (edge === "center") return {...n,tabs:[...n.tabs,tab],active:tab};
    const inserted = stack(newId,[tab]);
    const leading = edge === "left" || edge === "top";
    return {kind:"split",id:newId+":split",axis:edge==="left" || edge==="right" ? "horizontal":"vertical",
      ratio:leading ? .35:.65,first:leading ? inserted:n,second:leading ? n:inserted};
  }) ?? root;
}
export function resizeSplit(root: Layout, id: string, ratio: number): Layout {
  if (!Number.isFinite(ratio)) return root;
  const clamped = Math.max(.12,Math.min(.88,ratio));
  return edit(root,n => n.kind === "split" && n.id === id && n.ratio !== clamped ? {...n,ratio:clamped}:n) ?? root;
}

/** Relocate a whole panel, keeping its active tab and relative tab order. */
export function moveStack(root: Layout, from: string, to: string, edge: Edge, splitId: string): Layout {
  const source = findStack(root,from), target = findStack(root,to);
  if (!source || !target || source === target || source.tabs.some(id=>target.tabs.includes(id))) return root;
  if (edge !== "center" && (!splitId || hasId(root,splitId))) return root;
  const pruned = edit(root,n=>n===source?null:n);
  if (!pruned) return root;
  return edit(pruned,n=>{
    if (n!==target) return n;
    if (edge === "center") return {...target,tabs:[...target.tabs,...source.tabs],active:source.active};
    const leading = edge === "left" || edge === "top";
    return {kind:"split",id:splitId,axis:edge==="left" || edge==="right"?"horizontal":"vertical",
      ratio:leading?.35:.65,first:leading?source:target,second:leading?target:source};
  }) ?? root;
}

/** Reorder by a stable anchor, so no stale tab indices are used after a drag. */
export function reorderTab(root: Layout, group: string, tab: string, anchor: string, after = false): Layout {
  return edit(root,node=>{
    if(node.kind!=="stack"||node.id!==group||tab===anchor||!node.tabs.includes(tab)||!node.tabs.includes(anchor))return node;
    const tabs=node.tabs.filter(id=>id!==tab);
    tabs.splice(tabs.indexOf(anchor)+(after?1:0),0,tab);
    return tabs.every((id,i)=>id===node.tabs[i])?node:{...node,tabs};
  })??root;
}

/** Close a single tab. An empty root stays available for a caller to reset. */
export function closeTab(root: Layout, group: string, tab: string): Layout {
  return edit(root,node=>{
    if(node.kind!=="stack"||node.id!==group)return node;
    const index=node.tabs.indexOf(tab);
    if(index<0)return node;
    const tabs=node.tabs.filter(id=>id!==tab);
    if(!tabs.length)return node===root?{...node,tabs,active:""}:null;
    return {...node,tabs,active:node.active===tab?tabs[Math.min(index,tabs.length-1)]:node.active};
  })??root;
}
/** Restore a floating tab to its former group, or the first available group. */
export function restoreTab(root: Layout, group: string, tab: string, edge: Edge = "center", newId = ""): Layout {
  function owns(node: Layout): boolean {
    return node.kind==="stack" ? node.tabs.includes(tab) : owns(node.first)||owns(node.second);
  }
  function first(node: Layout): Stack { return node.kind==="stack"?node:first(node.first); }
  if (owns(root)) return root;
  const target=findStack(root,group)??(edge==="center"?first(root):undefined);
  if(!target)return root;
  if(edge==="center"||!target.tabs.length){
    return edit(root,node=>node===target?{...target,tabs:[...target.tabs,tab],active:tab}:node)??root;
  }
  if(!newId||hasId(root,newId)||hasId(root,newId+":split"))return root;
  const added=stack(newId,[tab]), leading=edge==="left"||edge==="top";
  return edit(root,node=>node===target
    ?{kind:"split",id:newId+":split",axis:edge==="left"||edge==="right"?"horizontal":"vertical",
      ratio:leading?.35:.65,first:leading?added:target,second:leading?target:added}
    :node)??root;
}
