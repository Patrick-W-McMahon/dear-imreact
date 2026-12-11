import React, {useState} from "react";
import {Workspace, stack} from "dear-imreact";

const start = () => ({
  kind: "split", id: "editor-layout", axis: "horizontal", ratio: .62,
  first: stack("main", ["editor", "preview"]),
  second: stack("side", ["inspector", "notes"])
});
const panels = {
  editor: {title:"Editor", content:"A fixed tab. Drag Preview to either side of it to change the order."},
  preview: {title:"Preview", closable:true, content:"Drag next to Editor to reorder, or click X to close. Reset restores this tab."},
  inspector: {title:"Inspector", content:"Drag the separator to resize the workspace."},
  notes: {title:"Notes", content:"Panels can hold any React content."}
};

export default function Example() {
  const [layout, setLayout] = useState(start);
  return React.createElement(
    React.Fragment, null,
    React.createElement("button", {type:"button", onClick:()=>setLayout(start())}, "Reset layout"),
    React.createElement("div", {style:{height:290, marginTop:10}},
      React.createElement(Workspace, {layout,onLayoutChange:setLayout,panels}))
  );
}
