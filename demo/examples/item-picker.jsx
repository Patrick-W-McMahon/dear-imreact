import React,{useState} from "react";
import {FloatingItemPicker,ItemPicker} from "dear-imreact";
const choices=[
 {value:"ocean",label:"Ocean",description:"Cool blue",preview:<span className="demo-swatch" style={{"--demo-swatch":"#2e77b8"}}/>},
 {value:"amber",label:"Amber",description:"Warm amber",preview:<span className="demo-swatch" style={{"--demo-swatch":"#be7218"}}/>},
 {value:"custom",label:"Custom",description:"Not available in this demo",disabled:true}
];
export default function PickerDemo(){
 const [picked,setPicked]=useState("ocean"),[preview,setPreview]=useState(null);
 return <><FloatingItemPicker label="Palette" value={picked} onPick={setPicked} onPreviewChange={setPreview} searchable
   sections={[{id:"palettes",label:"Demo palettes",items:choices}]}/>
   <p role="status">Saved choice: {picked}{preview&&preview!==picked?"; previewing: "+preview:""}</p>
   <PickerStateDemo/></>;
}

function PickerStateDemo(){
 const [mode,setMode]=useState("ready"),[value,setValue]=useState(null);
 return <div className="demo-toggle-stack">
  <label>Example list state <select value={mode} onChange={e=>setMode(e.target.value)}>
   <option value="ready">Ready</option><option value="loading">Loading</option><option value="empty">Empty</option>
  </select></label>
  <ItemPicker label="Palette library" variant="rows" value={value} searchable loading={mode==="loading"}
   sections={[{id:"library",label:"Colors",items:mode==="ready"?choices:[]}]} onPick={setValue}/>
 </div>;
}
