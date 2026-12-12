import React,{useState} from "react";
import {Switch,ButtonGroup} from "dear-imreact";
export default function ToggleDemo(){
 const [grid,setGrid]=useState(false),[mode,setMode]=useState("list"),[layers,setLayers]=useState(["labels"]);
 return <div className="demo-toggle-stack">
   <Switch label="Show grid" checked={grid} onCheckedChange={setGrid}/>
   <ButtonGroup label="View style" options={[{id:"list",label:"List"},{id:"split",label:"Split",disabled:true},{id:"cards",label:"Cards"}]} value={mode} onValueChange={setMode}/>
   <ButtonGroup label="Overlays" mode="multiple" options={[{id:"labels",label:"Labels"},{id:"guides",label:"Guides"}]} value={layers} onValueChange={setLayers}/>
   <p role="status">Grid {grid?"on":"off"} · {mode} · {layers.length} overlays</p>
 </div>;
}
