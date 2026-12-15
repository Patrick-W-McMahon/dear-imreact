import React,{useState} from "react";
import {CodeView,ButtonGroup,Switch} from "dear-imreact";

const examples={
 "JavaScript":Array.from({length:15},(_,i)=>[
  "// Example "+(i+1)+": edit and navigate this sample. It is never executed.",
  "export function greet"+(i+1)+"(name) {",
  '  const count = 3;',
  '  return name ? "Hello, " + name.repeat(count) : null;',
  "}", ""
 ].join("\n")).join("\n"),
 "Python":'# A small greeting service\n\ndef greet(name: str, count: int = 3):\n    if not name:\n        return None\n    return [f"Hello, {name}!" for _ in range(count)]\n\nprint(greet("Ada"))\n',
 "JSON":'{\n  "name": "Catalog",\n  "enabled": true,\n  "refreshSeconds": 30,\n  "sections": ["Charts", "Controls"],\n  "fallback": null\n}\n'
};
const customColors={comment:"#8b6744",keyword:"#9d365d",string:"#1a6655",number:"#85491f",literal:"#673bb1",name:"#2c6398"};
const customDarkColors={comment:"#cfab86",keyword:"#ffa8c9",string:"#89e5c7",number:"#ffd09a",literal:"#d7baff",name:"#aad5ff"};

export default function CodeViewDemo(){
 const [drafts,setDrafts]=useState(examples);
 const [language,setLanguage]=useState("JavaScript"),[palette,setPalette]=useState("default");
 const [mode,setMode]=useState("view");
 const [numbers,setNumbers]=useState(true),[map,setMap]=useState(true),[wrap,setWrap]=useState(false);
 const colors=palette==="light"?customColors:palette==="dark"?customDarkColors:undefined;
 const value=drafts[language];
 function edit(value){setDrafts(prev=>({...prev,[language]:value}));}
 return <div className="demo-code-view">
  <div className="demo-code-view-actions demo-code-view-examples">
   <label>Language <select value={language} onChange={e=>setLanguage(e.target.value)}>{Object.keys(examples).map(name=><option key={name}>{name}</option>)}</select></label>
   <label>Color scheme <select value={palette} onChange={e=>setPalette(e.target.value)}>
    <option value="default">Follow theme</option><option value="light">Custom Paper</option><option value="dark">Custom Midnight</option>
   </select></label>
  </div>
  <div className="demo-code-view-actions">
   <ButtonGroup label="Code View mode" options={[{id:"view",label:"View"},{id:"edit",label:"Edit"}]} value={mode} onValueChange={setMode}/>
   <Switch label="Line numbers" checked={numbers} onCheckedChange={setNumbers}/>
   <Switch label="Minimap" checked={map} onCheckedChange={setMap}/>
   <Switch label="Wrap lines" checked={wrap} onCheckedChange={setWrap}/>
   <button type="button" onClick={()=>edit(examples[language])}>Reset sample</button>
  </div>
  <div className="demo-code-view-palette" data-palette={palette}>
   <CodeView value={value} onChange={edit} mode={mode} label={language+" example"} language={language}
    syntaxColors={colors} rows={12} lineNumbers={numbers} minimap={map} wrap={wrap}/>
  </div>
  <p>Color schemes set token colors without changing the code. Edit uses a plain-text editor; switch to View to see your draft highlighted. The example never runs the code.</p>
  <p>Click, drag, or scroll the minimap, or focus it and use the arrow, Page Up, Page Down, Home and End keys.</p>
 </div>;
}
