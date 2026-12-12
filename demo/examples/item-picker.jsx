import React,{useState} from "react";
import {ItemPicker} from "dear-imreact";
const choices=[
 {value:"ocean",label:"Ocean",description:"Cool blue",preview:<span className="demo-swatch" style={{"--demo-swatch":"#2e77b8"}}/>},
 {value:"amber",label:"Amber",description:"Warm amber",preview:<span className="demo-swatch" style={{"--demo-swatch":"#be7218"}}/>},
 {value:"custom",label:"Custom",description:"Not available in this demo",disabled:true}
];
export default function PickerDemo(){
 const [picked,setPicked]=useState("ocean"),[preview,setPreview]=useState(null);
 return <><ItemPicker label="Palette" value={picked} onPick={setPicked} onPreviewChange={setPreview} searchable
   sections={[{id:"palettes",label:"Demo palettes",items:choices}]}/>
   <p role="status">Saved choice: {picked}{preview&&preview!==picked?"; previewing: "+preview:""}</p></>;
}
