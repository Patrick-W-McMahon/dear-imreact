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
