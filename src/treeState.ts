export interface TreeBranch<T = unknown> {
  id: string;
  label: string;
  children?: readonly TreeBranch<T>[];
  data?: T;
  disabled?: boolean;
}
export interface TreeRow<T = unknown> {
  node: TreeBranch<T>;
  parent: string | null;
  depth: number;
  position: number;
  siblings: number;
}
export function visibleTreeRows<T>(nodes: readonly TreeBranch<T>[], expanded: ReadonlySet<string>): TreeRow<T>[] {
  const rows: TreeRow<T>[] = [];
  const visit = (items: readonly TreeBranch<T>[], parent: string | null, depth: number) => {
    items.forEach((node,index)=>{
      rows.push({node,parent,depth,position:index+1,siblings:items.length});
      if (node.children?.length && expanded.has(node.id)) visit(node.children,node.id,depth+1);
    });
  };
  visit(nodes,null,1);
  return rows;
}
export type TreeKeyAction = {kind:"focus";id:string}|{kind:"expand";id:string;open:boolean}|{kind:"select";id:string};
export function treeKeyAction(rows: readonly TreeRow[], expanded: ReadonlySet<string>, id: string, key: string): TreeKeyAction | undefined {
  const index=rows.findIndex(row=>row.node.id===id);
  if (index<0) return;
  const item=rows[index], node=item.node;
  const focus=(row?:TreeRow):TreeKeyAction|undefined=>row?{kind:"focus",id:row.node.id}:undefined;
  switch(key){
    case "ArrowDown":return focus(rows[index+1]);
    case "ArrowUp":return focus(rows[index-1]);
    case "Home":return focus(rows[0]);
    case "End":return focus(rows.at(-1));
    case "ArrowRight":
      if (!node.disabled && node.children?.length) {
        return expanded.has(id)?focus(rows[index+1]):{kind:"expand",id,open:true};
      }
      return;
    case "ArrowLeft":
      if (!node.disabled && expanded.has(id) && node.children?.length)return {kind:"expand",id,open:false};
      return focus(rows.find(row=>row.node.id===item.parent));
    case "Enter":case " ":return node.disabled?undefined:{kind:"select",id};
  }
}
