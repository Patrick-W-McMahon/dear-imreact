import {useState} from "react";
import {BreakdownBar} from "dear-imreact";
const mib=1024*1024;
const sizes=[
 {id:"code",label:"Code and text",value:.65*mib},
 {id:"images",label:"Images",value:4.25*mib},
 {id:"media",label:"Models and media",value:7.10*mib},
 {id:"other",label:"Other files",value:0},
];
const unknown=[
 {id:"code",label:"Code and text",value:0},
 {id:"images",label:"Images",value:Number.NaN},
 {id:"media",label:"Models and media",value:-1},
];
const formatBytes=bytes=>bytes>=mib?(bytes/mib).toFixed(2)+" MiB":bytes>=1024?(bytes/1024).toFixed(0)+" KiB":bytes+" B";

function BreakdownControls({numbered,onNumbers,size,onSize}){
 return <div className="demo-breakdown-controls">
  <label><input type="checkbox" checked={numbered} onChange={e=>onNumbers(e.target.checked)}/> Show segment numbers</label>
  <label>Bar height <select value={size} onChange={e=>onSize(e.target.value)}>
   <option value="thin">Thin</option><option value="regular">Regular</option><option value="thick">Thick</option>
  </select></label>
 </div>;
}
export default function BreakdownExample(){
 const [measured,setMeasured]=useState(true);
 const [numbered,setNumbered]=useState(false),[size,setSize]=useState("regular");
 return <div className="demo-breakdown">
  <label><input type="checkbox" checked={measured} onChange={e=>setMeasured(e.target.checked)}/> Measured package</label>
  <BreakdownControls numbered={numbered} onNumbers={setNumbered} size={size} onSize={setSize}/>
  <BreakdownBar size={size} showSegmentNumbers={numbered} label="Size and contents" segments={measured?sizes:unknown} formatValue={formatBytes} totalLabel="Measured total"/>
 </div>;
}

const languages=[
 {id:"javascript",label:"JavaScript",value:52,color:"#d4ad32"},
 {id:"typescript",label:"TypeScript",value:28,color:"#3178c6"},
 {id:"html",label:"HTML",value:12,color:"#e44d26"},
 {id:"css",label:"CSS",value:8,color:"#7954b4"},
];
export function LanguageBreakdownExample(){
 const [numbered,setNumbered]=useState(false),[size,setSize]=useState("regular");
 return <div className="demo-breakdown">
   <BreakdownControls numbered={numbered} onNumbers={setNumbered} size={size} onSize={setSize}/>
   <BreakdownBar size={size} showSegmentNumbers={numbered} label="Repository languages" segments={languages}
   formatValue={value=>value+"%"} showTotal={false}/></div>;
}
