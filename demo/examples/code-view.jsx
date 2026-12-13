import React,{useState} from "react";
import {CodeView,ButtonGroup} from "dear-imreact";

const sample = '// Edit this sample. It is never executed.\nexport function greet(name) {\n  return "Hello, " + name;\n}';

export default function CodeViewDemo(){
 const [value,setValue]=useState(sample);
 const [mode,setMode]=useState("view");
 return <div className="demo-code-view">
  <div className="demo-code-view-actions">
   <ButtonGroup label="Code View mode" options={[{id:"view",label:"View"},{id:"edit",label:"Edit"}]} value={mode} onValueChange={setMode}/>
   <button type="button" onClick={()=>setValue(sample)}>Reset sample</button>
  </div>
  <CodeView value={value} onChange={setValue} mode={mode} label="Greeting example" language="JavaScript"/>
  <p>Editing changes the draft only. Switching back to View keeps your edits.</p>
 </div>;
}
