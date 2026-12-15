import React,{useRef,useState} from "react";
import {ToastViewport} from "dear-imreact";

function DocumentIcon(){
 return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M6 3h8l4 4v14H6z M14 3v5h4 M9 12h6 M9 16h6"/></svg>;
}

export default function ToastRichDemo(){
 const [items,setItems]=useState([]),[outcomes,setOutcomes]=useState([]);
 const sequence=useRef(0);
 function show(){
  setItems([{id:"rich-"+(++sequence.current),title:"Workspace export ready",severity:"success",timeoutMs:0,
    icon:{kind:"custom",content:<DocumentIcon/>},announcement:"Three files are ready. The export only contains your selected project files.",
    content:<><p>Three files are ready for review. The export only includes files you selected for this project.</p><ul><li><strong>Project brief:</strong> final review copy</li><li><strong>Layout:</strong> includes the latest board changes</li><li><strong>Readme:</strong> lists export options and next steps</li></ul><p>The originals were not moved or modified.</p></>}]);
 }
 return <div className="demo-toggle-stack">
   <div><button type="button" onClick={show}>Show rich message with custom icon</button></div>
   <p role="status">{outcomes.length?outcomes.at(-1):"Rich example stays until dismissed."}</p>
   <ToastViewport label="Rich demo notification" items={items} position="top-right" onDismiss={(id,why)=>{setOutcomes(v=>[...v.slice(-2),why==="manual"?"Dismissed the rich message.":"Rich message expired."]);setItems(v=>v.filter(x=>x.id!==id));}}/>
 </div>;
}

export function ToastProgressDemo(){
 const [items,setItems]=useState([]),[events,setEvents]=useState([]);
 const sequence=useRef(0);
 function show(placement,style){
   const title=placement==="top"?"Preview saved":"Sync needs attention";
   setItems([{id:"bar-"+(++sequence.current),title,timeoutMs:3600,severity:placement==="top"?"success":"warning",
     icon:{kind:"severity"},detail:"Hover or focus inside the toast to pause the countdown.",progress:{placement,style}}]);
 }
 return <div className="demo-toggle-stack">
   <div><button type="button" onClick={()=>show("top","solid")}>Show top solid countdown</button>
   {" "}<button type="button" onClick={()=>show("bottom","segments")}>Show bottom segmented countdown</button>
   {" "}<button type="button" onClick={()=>show("bottom","numeric")}>Show numeric countdown</button></div>
   <p role="status">{events.length?"Dismissal history: "+events.join(", "):"Try a solid bar, whole segments, or a seconds badge that reaches 0s."}</p>
   <ToastViewport label="Countdown demo notification" items={items} position="bottom-right" onDismiss={(id,reason)=>{setEvents(v=>[...v.slice(-3),reason]);setItems(v=>v.filter(x=>x.id!==id));}}/>
 </div>;
}
