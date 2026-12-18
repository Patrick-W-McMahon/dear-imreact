import {useEffect,useRef,useState,type CSSProperties,type KeyboardEvent,type MouseEvent,type ReactNode} from "react";

export interface BreadcrumbItem {
  id:string;
  label:string;
  href?:string;
}

export interface BreadcrumbPathEditor {
  /** Canonical full path owned by the host. Copied into a new draft when editing opens. */
  path:string;
  /** Called with the exact draft; the host decides how to resolve or validate it. */
  onPathSubmit:(path:string)=>void;
  inputLabel?:string;
  editLabel?:string;
}

export interface BreadcrumbsProps {
  items:readonly BreadcrumbItem[];
  label?:string;
  /** Maximum visible slots (including overflow). Default 5, minimum 3. */
  maxVisible?:number;
  /** Decorative separator. Defaults to a chevron, or slash when path editing is enabled. */
  separator?:ReactNode;
  /** Called for a native link; a router may preventDefault for its own navigation. */
  onNavigate?:(item:BreadcrumbItem,event:MouseEvent<HTMLAnchorElement>)=>void;
  /** Opt in to an Explorer-style editable path bar. */
  pathEditor?:BreadcrumbPathEditor;
}

const primary=(event:MouseEvent)=>event.button===0&&!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey;
const pathBarStyle:CSSProperties={display:"flex",alignItems:"center",flexWrap:"wrap",gap:6,minWidth:0,padding:"4px 6px",
  border:"1px solid var(--di-border,var(--line-strong,#667085))",borderRadius:6};
export function Breadcrumbs({items,label="Breadcrumb",maxVisible=5,separator,onNavigate,pathEditor}:BreadcrumbsProps){
  const [draft,setDraft]=useState<string|null>(null);
  const input=useRef<HTMLInputElement>(null);
  const editButton=useRef<HTMLButtonElement>(null);
  const restore=useRef(false);
  const canEdit=pathEditor!==undefined;
  const editing=canEdit&&draft!==null;
  useEffect(()=>{
    if(editing){
      input.current?.focus();
      input.current?.select();
    }else if(restore.current){
      restore.current=false;
      editButton.current?.focus();
    }
  },[editing]);
  useEffect(()=>{if(!canEdit)setDraft(null);},[canEdit]);
  const disclosure=useRef<HTMLDetailsElement>(null);
  const summary=useRef<HTMLElement>(null);
  const limit=Number.isFinite(maxVisible)?Math.max(3,Math.floor(maxVisible)):5;
  const folded=items.length>limit;
  const hidden=folded?items.slice(1,items.length-limit+2):[];
  const tail=folded?items.slice(items.length-limit+2):items;
  useEffect(()=>{
    if(!folded)return;
    const closeOutside=(event:PointerEvent)=>{
      const node=disclosure.current;
      if(node?.open&&event.target instanceof Node&&!node.contains(event.target))node.open=false;
    };
    document.addEventListener("pointerdown",closeOutside);
    return ()=>document.removeEventListener("pointerdown",closeOutside);
  },[folded]);
  if(!items.length&&!pathEditor)return null;
  function beginEdit(){
    if(pathEditor&&!editing)setDraft(pathEditor.path);
  }
  function finishEdit(submit:boolean){
    if(!pathEditor||draft===null)return;
    restore.current=true;
    setDraft(null);
    if(submit)pathEditor.onPathSubmit(draft);
  }
  function editKey(event:KeyboardEvent<HTMLInputElement>){
    if(event.key!=="Enter"&&event.key!=="Escape")return;
    if(event.nativeEvent.isComposing)return;
    event.preventDefault();
    event.stopPropagation();
    finishEdit(event.key==="Enter");
  }
  const current=items[items.length-1];
  function escape(event:KeyboardEvent<HTMLDetailsElement>){
    if(event.key!=="Escape"||!event.currentTarget.open)return;
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.open=false;
    summary.current?.focus();
  }
  function entry(item:BreadcrumbItem,inOverflow=false){
    const isCurrent=item===current;
    if(isCurrent&&(!pathEditor||!item.href))return <span aria-current="page">{item.label}</span>;
    return item.href?<a href={item.href} aria-current={isCurrent?"page":undefined} onClick={event=>{
      if(!pathEditor||primary(event))onNavigate?.(item,event);
      if(inOverflow&&primary(event)){
        if(disclosure.current)disclosure.current.open=false;
        if(event.defaultPrevented&&document.activeElement===event.currentTarget)summary.current?.focus();
      }
    }}>{item.label}</a>:<span>{item.label}</span>;
  }
  const divider=<span aria-hidden="true" className="di-breadcrumb-separator">{separator===undefined?(pathEditor?"/":"›"):separator}</span>;
  const trail=<ol className="di-breadcrumb-list">
    {folded&&<li key={items[0].id}>{entry(items[0])}</li>}
    {folded&&<li className="di-breadcrumb-fold">
      {divider}
      <details ref={disclosure} onKeyDown={escape}>
        <summary ref={summary} aria-label={`Show ${hidden.length} hidden breadcrumbs`}>…</summary>
        <ol aria-label="Hidden breadcrumbs">{hidden.map(item=><li key={item.id}>{entry(item,true)}</li>)}</ol>
      </details>
    </li>}
    {tail.map((item,index)=><li key={item.id}>{(folded||index>0)&&divider}{entry(item)}</li>)}
  </ol>;
  if(!pathEditor)return <nav className="di-breadcrumbs" aria-label={label}>{trail}</nav>;
  return <nav className="di-breadcrumbs di-breadcrumbs-path" aria-label={label} style={pathBarStyle}>
    {editing?<>
      <input ref={input} type="text" aria-label={pathEditor.inputLabel??"Full path"} value={draft??""}
        onChange={event=>setDraft(event.target.value)} onKeyDown={editKey} autoComplete="off" spellCheck={false}
        style={{flex:"1 1 130px",minWidth:0}}/>
      <button type="button" onClick={()=>finishEdit(true)}>Go</button>
      <button type="button" onClick={()=>finishEdit(false)}>Cancel</button>
    </>:<>
      {trail}
      <span className="di-breadcrumb-path-blank" aria-hidden="true"
        style={{display:"block",alignSelf:"stretch",flex:"1 1 32px",minBlockSize:30,cursor:"text"}}
        onClick={event=>{if(primary(event))beginEdit();}}/>
      <button ref={editButton} type="button" onClick={event=>{if(primary(event))beginEdit();}}>
        {pathEditor.editLabel??"Edit path"}
      </button>
    </>}
  </nav>;
}
