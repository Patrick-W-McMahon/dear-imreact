import React from "react";
import {createRoot} from "react-dom/client";
import {Workspace,stack} from "../dist/index.js";

const h=React.createElement;
const start=()=>({kind:"split",id:"demo-split",axis:"horizontal",ratio:.56,first:stack("work",["editor","preview"]),second:stack("side",["inspector","notes"])});
const panels={
 editor:{title:"Editor",content:h("p",null,"Drag this tab into the side panel or pull it to an edge to split the workspace.")},
 preview:{title:"Preview",content:h("p",null,"Tabs and panels use the same layout model; no content is tied to this position.")},
 inspector:{title:"Inspector",content:h("p",null,"Drop a tab here to combine panels, or aim for a tinted edge.")},
 notes:{title:"Notes",content:h("p",null,"Move and resize freely. Reset restores the sample layout.")}
};
function Demo(){
 const [layout,setLayout]=React.useState(start);
 return h(React.Fragment,null,h("button",{type:"button",className:"reset",onClick:()=>setLayout(start())},"Reset layout"),
 h("div",{className:"demo-stage"},h(Workspace,{layout,onLayoutChange:setLayout,panels})));
}
createRoot(document.getElementById("app")).render(h(Demo));
