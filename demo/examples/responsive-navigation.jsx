import React,{useState} from "react";
import {ResponsiveNavigation} from "dear-imreact";

const items=[
  {id:"projects",label:"Projects",href:"#projects",icon:"P"},
  {id:"assets",label:"Assets",href:"#assets",icon:"A"},
  {id:"settings",label:"Settings",href:"#settings",icon:"S"},
];
export default function ResponsiveNavigationDemo(){
  const [activeId,setActiveId]=useState("projects");
  const [size,setSize]=useState("auto");
  return <div>
    <label>Preview width <select value={size} onChange={event=>setSize(event.target.value)}>
      <option value="auto">Fit available width</option><option value="760">Tablet (760 px)</option><option value="360">Phone (360 px)</option>
    </select></label>
    <div style={{width:size==="auto"?"100%":size+"px",maxWidth:"100%",marginTop:12}}>
      <ResponsiveNavigation items={items} activeId={activeId} appName="Studio"
        onNavigate={(item,event)=>{
          if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
          event.preventDefault();setActiveId(item.id);
        }}>
        <h3>{items.find(item=>item.id===activeId).label}</h3>
        <p>Resize or collapse the navigation without replacing the workspace.</p>
        <label>Scratch note <input defaultValue="Keep this draft" /></label>
      </ResponsiveNavigation>
    </div>
  </div>;
}
