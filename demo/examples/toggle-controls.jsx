import React,{useId,useState} from "react";
import {Switch,ButtonGroup} from "dear-imreact";

const views=[{id:"list",label:"List"},{id:"split",label:"Split",disabled:true},{id:"cards",label:"Cards"}];
const overlays=[{id:"labels",label:"Labels"},{id:"guides",label:"Guides"},{id:"snap",label:"Snap",disabled:true}];

export default function ToggleDemo(){
 const prefix=useId();
 const [grid,setGrid]=useState(false),[slide,setSlide]=useState(false),[mode,setMode]=useState("list"),[layers,setLayers]=useState(["labels"]);
 return <div className="demo-toggle-stack">
   <section aria-label="Switch states">
     <strong>Switches</strong>
     <div style={{display:"flex",flexWrap:"wrap",gap:"0.25rem 1rem"}}>
       <Switch label="Standard switch" checked={grid} onCheckedChange={setGrid} aria-describedby={prefix+"-switch"}/>
       <Switch label="Sliding switch" animation="slide" checked={slide} onCheckedChange={setSlide} aria-describedby={prefix+"-switch"}/>
       <Switch label="Workspace sync" checked disabled onCheckedChange={()=>{}}/>
       <Switch label="Guest editing" checked={false} disabled onCheckedChange={()=>{}}/>
     </div>
     <small id={prefix+"-switch"}>Try immediate and sliding switches with Space, Enter, or a click. Sliding respects reduced motion. Workspace sync and guest editing are locked.</small>
   </section>
   <section aria-label="Single selection">
     <strong>Choose one layout</strong>
     <p style={{margin:"0.25rem 0"}}><small id={prefix+"-layout"}>Use arrow keys to change layout. Split is unavailable.</small></p>
     <ButtonGroup label="View style" aria-describedby={prefix+"-layout"} options={views} value={mode} onValueChange={setMode}/>
   </section>
   <section aria-label="Multiple selections">
     <strong>Choose any overlays</strong>
     <p style={{margin:"0.25rem 0"}}><small id={prefix+"-overlays"}>Tab between buttons, then use Space or Enter. Snap is unavailable.</small></p>
     <ButtonGroup label="Overlays" aria-describedby={prefix+"-overlays"} mode="multiple" options={overlays} value={layers} onValueChange={setLayers}/>
   </section>
   <p role="status">Standard {grid?"on":"off"} · Sliding {slide?"on":"off"} · {views.find(view=>view.id===mode)?.label} layout · {overlays.filter(option=>layers.includes(option.id)).map(option=>option.label).join(", ")||"No overlays"}</p>
 </div>;
}
