import { useState } from "react";
import { TreeView, lightTreeTheme } from "dear-imreact";

const nodes = [
  { id:"computer", label:"My Computer", children:[
    { id:"disk", label:"Local Disk (C:)", children:[
      { id:"projects", label:"Projects", children:[
        { id:"studio", label:"Studio", children:[
          { id:"draft", label:"Drafts", children:[
            { id:"sketch", label:"Storyboard sketches and reference notes.txt" },
            { id:"palette", label:"Palette.png" },
          ] },
          { id:"readme", label:"Readme.txt" },
        ] },
        { id:"archive", label:"Archive", children:[{ id:"old", label:"Old versions" }] },
      ] },
      { id:"system", label:"System", children:[{ id:"fonts", label:"Fonts" }] },
    ] },
    { id:"media", label:"Removable Media", children:[{ id:"pictures", label:"Pictures" }] },
  ] },
  { id:"network", label:"Network", children:[{ id:"shared", label:"Shared folders", disabled:true }] },
];
const expanded = ["computer", "disk", "projects", "studio", "draft"];
const compact = { rowHeight:"28px", iconSize:"14px", indent:"17px", radius:"2px", fontSize:"13px" };

function ClassicToggle(open) {
  return <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.2">
    <rect x="2.5" y="2.5" width="11" height="11" rx=".5" />
    <path d={open ? "M5 8h6" : "M5 8h6m-3-3v6"} />
  </svg>;
}

export default function ClassicFolders() {
  const [chosen, setChosen] = useState("");
  return <div className="demo-classic-tree">
    <div style={{display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,16rem),1fr))", gap:12}}>
      {[["Dark", { ...compact, guide:"#7089a9" }], ["Light", { ...lightTreeTheme, ...compact, guide:"#7a8da8" }]]
        .map(([name, theme]) => <div key={name} style={{minWidth:0}}>
          <p style={{marginBlock:"0 5px"}}>{name}</p>
          <TreeView nodes={nodes} label={name + " classic folders"} defaultExpandedIds={expanded}
            defaultSelectedId="readme" guideStyle="branches" renderToggle={ClassicToggle} theme={theme}
            onSelect={node => setChosen(node.label)} />
        </div>)}
    </div>
    <p role="status">{chosen ? "Selected: " + chosen : "Expand a folder or choose a file."}</p>
  </div>;
}
