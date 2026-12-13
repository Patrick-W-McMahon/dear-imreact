import React,{useState} from "react";
import {SplitButton} from "dear-imreact";

export default function SplitButtonDemo(){
  const [result,setResult]=useState("No export requested.");
  return <div className="demo-toggle-stack">
    <SplitButton label="Export PNG" menuLabel="Export formats" onAction={()=>setResult("PNG selected.")}
      items={[
        {id:"svg",label:"Export SVG",onSelect:()=>setResult("SVG selected.")},
        {id:"pdf",label:"Export PDF",disabled:true,onSelect:()=>{}},
        {id:"webp",label:"Export WebP",onSelect:()=>setResult("WebP selected.")},
      ]} />
    <small>Press the main button for PNG, or open Export formats. Use the arrow keys to pick a format and Escape to close.</small>
    <p role="status">{result}</p>
  </div>;
}
