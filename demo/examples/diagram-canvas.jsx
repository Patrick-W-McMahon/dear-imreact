import {useState} from "react";
import {DiagramCanvas} from "dear-imreact";

const initial=[
 {id:"idle",label:"Idle",detail:"Default state",x:24,y:90},
 {id:"walk",label:"Walk",detail:"Movement",x:240,y:24},
 {id:"run",label:"Run",detail:"Faster movement",x:448,y:90},
 {id:"land",label:"Land",detail:"Return to idle",x:240,y:192},
];
const transitions=[
 {id:"begin",from:"idle",to:"walk",label:"Move"},
 {id:"stop",from:"walk",to:"idle",label:"Stop"},
 {id:"speed",from:"walk",to:"run",label:"Speed up"},
 {id:"hit",from:"run",to:"land",label:"Ground contact"},
 {id:"ready",from:"land",to:"idle",label:"Animation ends"},
];
export default function DiagramCanvasDemo(){
 const [nodes,setNodes]=useState(initial),[selected,setSelected]=useState("idle"),[snap,setSnap]=useState(true);
 return <div>
   <p>Arrange example avatar states. Arrows show direction only; this preview does not run the state machine.</p>
   <label><input type="checkbox" checked={snap} onChange={event=>setSnap(event.target.checked)}/> Snap to the grid</label>{" "}
   <button type="button" onClick={()=>{setNodes(initial);setSelected("idle")}}>Reset layout</button>
   <DiagramCanvas label="Example avatar states" nodes={nodes} edges={transitions} width={600} height={280}
     selectedId={selected} onSelect={setSelected} grid={snap?8:0}
     onMove={(id,position)=>setNodes(current=>current.map(node=>node.id===id?{...node,...position}:node))}/>
   <p>Selected: {nodes.find(node=>node.id===selected)?.label}</p>
 </div>;
}
