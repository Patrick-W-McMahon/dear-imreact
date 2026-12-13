import React,{useState} from "react";
import {CodeView,ButtonGroup,Switch} from "dear-imreact";

const intro = '// Edit and navigate this sample. It is never executed.\n\n';
const sample = intro + Array.from({length:28},(_,i)=>[
 `// Example ${String(i+1).padStart(2,"0")}: a longer line that also demonstrates soft wrapping in a narrow viewport.`,
 `export function greet${i+1}(name) {`,
 '  return "Hello, " + name;',
 '}',
 '',
].join("\n")).join("\n");

export default function CodeViewDemo(){
 const [value,setValue]=useState(sample);
 const [mode,setMode]=useState("view");
 const [numbers,setNumbers]=useState(true),[map,setMap]=useState(true),[wrap,setWrap]=useState(false);
 return <div className="demo-code-view">
  <div className="demo-code-view-actions">
   <ButtonGroup label="Code View mode" options={[{id:"view",label:"View"},{id:"edit",label:"Edit"}]} value={mode} onValueChange={setMode}/>
   <Switch label="Line numbers" checked={numbers} onCheckedChange={setNumbers}/>
   <Switch label="Minimap" checked={map} onCheckedChange={setMap}/>
   <Switch label="Wrap lines" checked={wrap} onCheckedChange={setWrap}/>
   <button type="button" onClick={()=>setValue(sample)}>Reset sample</button>
  </div>
  <CodeView value={value} onChange={setValue} mode={mode} label="Greeting example" language="JavaScript" rows={12} lineNumbers={numbers} minimap={map} wrap={wrap}/>
  <p>Click, drag, or scroll the minimap, or focus it and use the arrow, Page Up, Page Down, Home and End keys. View and Edit share the same draft.</p>
 </div>;
}
