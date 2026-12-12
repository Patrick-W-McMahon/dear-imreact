import React,{useRef,useState} from "react";
import {ToastViewport,ToastPositionPicker} from "dear-imreact";
export default function ToastDemo(){
 const [pos,setPos]=useState("top-center"),[items,setItems]=useState([]);
 const sequence=useRef(0);
 function add(severity,title,timeoutMs){const id="demo-"+(++sequence.current);setItems(prev=>[...prev.slice(-2),{id,title,severity,timeoutMs}]);}
 return <div className="demo-toggle-stack">
   <ToastPositionPicker value={pos} onChange={setPos}/>
   <div><button type="button" onClick={()=>add("success","Preview saved",0)}>Show success</button>
   {" "}<button type="button" onClick={()=>add("warning","Temporary preview",2000)}>Show timed toast</button></div>
   <ToastViewport label="Demo notifications" items={items} position={pos} onDismiss={id=>setItems(prev=>prev.filter(i=>i.id!==id))}/>
 </div>;
}
