import * as React from "react";
import {treeKeyAction,visibleTreeRows,type TreeBranch,type TreeRow} from "./treeState.js";

const tokens={
  background:"bg",text:"text",muted:"muted",hover:"hover",selected:"selected",selectedText:"selected-text",
  focus:"focus",guide:"guide",icon:"icon",rowHeight:"row-height",indent:"indent",radius:"radius",
  fontFamily:"font-family",fontSize:"font-size",iconSize:"icon-size",gap:"gap",
} as const;
export type TreeTheme=Partial<Record<keyof typeof tokens,string>>;
export const lightTreeTheme:TreeTheme = {
  background:"#f8fbff",text:"#192940",muted:"#52617a",hover:"#e5eefb",selected:"#d5e6ff",
  selectedText:"#122b51",focus:"#1854a0",guide:"#bac9df",icon:"#3f6592"
};
export interface TreeViewProps<T> {
  nodes: readonly TreeBranch<T>[];
  label?:string;
  className?:string;
  theme?:TreeTheme;
  /** Node IDs must be unique throughout one tree. */
  selectedId?:string|null;
  defaultSelectedId?:string|null;
  /** A controlled expansion state when provided. */
  expandedIds?:readonly string[];
  defaultExpandedIds?:readonly string[];
  onSelect?:(node:TreeBranch<T>)=>void;
  /** Optional native destination for enabled leaf rows. */
  getHref?:(node:TreeBranch<T>)=>string|undefined;
  onExpandedChange?:(ids:readonly string[])=>void;
  renderIcon?:(node:TreeBranch<T>,expanded:boolean)=>React.ReactNode;
  renderToggle?:(expanded:boolean)=>React.ReactNode;
  renderLabel?:(node:TreeBranch<T>)=>React.ReactNode;
  showGuides?:boolean;
  /** Explicit guide style; omit to retain the legacy showGuides behavior. */
  guideStyle?:"lines"|"branches";
}
function defaultIcon(branch:boolean,open:boolean){
  if(branch)return <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.45"><path d={open?"M2 6v8h12l2-7H5M2 6V4h5l2 2h6v1":"M2 5h5l2 2h7v7H2z"}/></svg>;
  return <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.45"><path d="M5 2.5h6l3 3v10H5zM10.5 2.5V6H14M7 9h5m-5 3h5"/></svg>;
}
export function TreeView<T>({nodes,label="Navigation tree",className,theme,selectedId,defaultSelectedId=null,
  expandedIds,defaultExpandedIds=[],onSelect,getHref,onExpandedChange,renderIcon,renderToggle,renderLabel,showGuides=false,guideStyle}:TreeViewProps<T>){
  const [innerSelected,setSelected]=React.useState(defaultSelectedId);
  const [innerExpanded,setExpanded]=React.useState<readonly string[]>(defaultExpandedIds);
  const [focusId,setFocusId]=React.useState<string|null>(null);
  const typeahead=React.useRef({term:"",stamp:0});
  const elements=React.useRef(new Map<string,HTMLElement>());
  const expanded=React.useMemo(()=>new Set(expandedIds??innerExpanded),[expandedIds,innerExpanded]);
  const rows=React.useMemo(()=>visibleTreeRows(nodes,expanded),[nodes,expanded]);
  const branchGuides=guideStyle==="branches";
  const rowsById=React.useMemo(()=>branchGuides?new Map(rows.map(row=>[row.node.id,row])):null,[rows,branchGuides]);
  const selected=selectedId===undefined?innerSelected:selectedId;
  const effective=rows.find(row=>row.node.id===focusId)?.node.id??rows.find(row=>row.node.id===selected)?.node.id??rows[0]?.node.id;
  const css=Object.fromEntries(Object.entries(theme??{}).map(([key,value])=>["--di-tree-"+tokens[key as keyof TreeTheme],value])) as React.CSSProperties;
  const focus=(id:string)=>{setFocusId(id);elements.current.get(id)?.focus();};
  const changeExpanded=(id:string,open:boolean)=>{
    const next=new Set(expanded);
    if(open) next.add(id); else next.delete(id);
    const list=Array.from(next);
    if(expandedIds===undefined)setExpanded(list);
    onExpandedChange?.(list);
  };
  const select=(row:TreeRow<T>)=>{
    if(row.node.disabled)return;
    if(selectedId===undefined)setSelected(row.node.id);
    onSelect?.(row.node);
  };
  function keyDown(event:React.KeyboardEvent,row:TreeRow<T>){
    const action=treeKeyAction(rows,expanded,row.node.id,event.key);
    if(action){
      event.preventDefault();
      if(action.kind==="focus")focus(action.id);
      else if(action.kind==="expand")changeExpanded(action.id,action.open);
      else select(row);
      return;
    }
    if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Home","End","Enter"," "].includes(event.key)){event.preventDefault();return;}
    if(event.key.length!==1||event.ctrlKey||event.metaKey||event.altKey)return;
    const t=typeahead.current, now=Date.now(), letter=event.key.toLocaleLowerCase();
    const title=t.stamp+600>now?t.term+letter:letter;
    t.term=title;t.stamp=now;
    const index=rows.indexOf(row);
    const order=[...rows.slice(index+1),...rows.slice(0,index+1)];
    const query=Array.from(title).every(c=>c===letter)?letter:title;
    const match=order.find(r=>r.node.label.toLocaleLowerCase().startsWith(query));
    if(match){event.preventDefault();focus(match.node.id);}
  }
  return <div role="tree" aria-label={label} className={["di-tree",className].filter(Boolean).join(" ")} style={css} data-guides={branchGuides?"branches":guideStyle==="lines"||showGuides?"on":undefined}>
    {rows.length===0 && <div className="di-tree-empty" role="presentation">No items</div>}
    {rows.map(row=>{
      const {node}=row, branch=!!node.children?.length, open=expanded.has(node.id);
      const href=!branch&&!node.disabled?getHref?.(node):undefined;
      const Row=href?"a":"div";
      const guides:("through"|"stop"|undefined)[]=[];
      if(rowsById&&row.parent!==null){
        guides.push(row.position<row.siblings?"through":"stop");
        let ancestor=rowsById.get(row.parent);
        while(ancestor?.parent!=null){
          guides.push(ancestor.position<ancestor.siblings?"through":undefined);
          ancestor=rowsById.get(ancestor.parent);
        }
        guides.reverse();
      }
      return <Row key={node.id} href={href} role="treeitem" aria-label={node.label} aria-level={row.depth}
        aria-posinset={row.position} aria-setsize={row.siblings} aria-expanded={branch?open:undefined}
        aria-selected={selected===node.id} aria-current={href&&selected===node.id?"page":undefined} aria-disabled={node.disabled||undefined}
        ref={(el:HTMLElement|null)=>{if(el)elements.current.set(node.id,el);else elements.current.delete(node.id);}}
        className="di-tree-row" data-leaf={branchGuides&&!branch||undefined} tabIndex={effective===node.id?0:-1}
        style={{"--di-tree-depth":row.depth-1} as React.CSSProperties}
        onFocus={()=>setFocusId(node.id)}
        onKeyDown={(e:React.KeyboardEvent<HTMLElement>)=>{
          if(href&&e.key==="Enter")return;
          if(href&&e.key===" "){e.preventDefault();e.currentTarget.click();return;}
          keyDown(e,row);
        }}
        onClick={(e:React.MouseEvent<HTMLElement>)=>{
          if(href&&(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey))return;
          focus(node.id);select(row);
        }}>
        <span className="di-tree-indent" aria-hidden="true">{guides.map((line,index)=>
          <span className="di-tree-guide-cell" data-line={line} key={index}/>)}</span>
        <span className="di-tree-toggle" data-branch={branch?"yes":undefined} aria-hidden="true"
          onClick={branch?(e=>{e.stopPropagation();focus(node.id);if(!node.disabled)changeExpanded(node.id,!open);}):undefined}>
          {branch?(renderToggle?renderToggle(open):<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6"><path d={open?"m4 6 4 4 4-4":"m6 4 4 4-4 4"}/></svg>):null}
        </span>
        <span className="di-tree-icon" aria-hidden="true">{renderIcon?renderIcon(node,open):defaultIcon(branch,open)}</span>
        <span className="di-tree-label">{renderLabel?renderLabel(node):node.label}</span>
      </Row>;
    })}
  </div>;
}
