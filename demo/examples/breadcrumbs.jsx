import React,{useState} from "react";
import {Breadcrumbs} from "dear-imreact";

const trail=["Workspace","Projects","Media Studio","Projects 2026","Winter Campaign","Audio","Narration","Mix review"];
export default function BreadcrumbsDemo(){
  const [depth,setDepth]=useState(trail.length),[limit,setLimit]=useState(4);
  const items=trail.slice(0,depth).map((label,index)=>({id:String(index),label,href:"#breadcrumb-"+index}));
  return <div>
    <label>Visible slots <select value={limit} onChange={event=>setLimit(Number(event.target.value))}>
      {[3,4,5,8].map(n=><option key={n} value={n}>{n}</option>)}
    </select></label>
    <Breadcrumbs items={items} maxVisible={limit} onNavigate={(item,event)=>{
      if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
      event.preventDefault();
      setDepth(Number(item.id)+1);
    }}/>
    <p><button type="button" onClick={()=>setDepth(trail.length)}>Reset path</button></p>
  </div>;
}

const explorerLabels=["Workspace","Projects","Media Studio","Audio"];
const paths=explorerLabels.map((_,index)=>"/"+explorerLabels.slice(0,index+1).join("/"));
export function ExplorerBreadcrumbsDemo(){
  const [index,setIndex]=useState(paths.length-1);
  const [error,setError]=useState("");
  const items=explorerLabels.slice(0,index+1).map((label,i)=>({id:String(i),label,href:"#path-"+i}));
  return <div>
    <p>Click a folder, click the blank area, or choose Edit path. Try typing <code>/Workspace/Projects</code>.</p>
    <Breadcrumbs label="Example project path" items={items}
      onNavigate={(item,event)=>{event.preventDefault();setIndex(Number(item.id));setError("");}}
      pathEditor={{path:paths[index],onPathSubmit:value=>{
        const next=paths.indexOf(value);
        if(next<0){setError("Folder not found in this demo.");return;}
        setIndex(next);setError("");
      }}}/>
    {error&&<p role="status">{error}</p>}
    <p><button type="button" onClick={()=>{setIndex(paths.length-1);setError("");}}>Reset path</button></p>
  </div>;
}
