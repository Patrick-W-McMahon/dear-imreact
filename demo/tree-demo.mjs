import React from "react";
import {TreeView,lightTreeTheme} from "../dist/index.js";
const h=React.createElement;
const items=[
 {id:"docs",label:"Documentation",children:[
  {id:"start",label:"Getting started",data:"Learn the basics, then customize the workspace."},
  {id:"api",label:"API reference",children:[
   {id:"layout",label:"Layout model",data:"Use nested splits and stacks to describe a workspace."},
   {id:"themes",label:"Design tokens",data:"Adjust colors, fonts, spacing and icons per component."}
  ]}
 ]},
 {id:"examples",label:"Examples",children:[
  {id:"editor",label:"Editor layout",data:"A central editor with a sidebar and separate inspector."},
  {id:"media",label:"Media browser",data:"Organize content by project, type or date."}
 ]},
 {id:"archived",label:"Archived material",disabled:true}
];
const palettes = {
 midnight:undefined,
 light:lightTreeTheme,
 terminal:{background:"#0d201b",text:"#ddfdec",muted:"#8fc2a7",hover:"#193a2e",selected:"#22533d",
  selectedText:"#e4ffef",focus:"#82f9b4",guide:"#376e54",icon:"#a4ffbe",fontFamily:"monospace",indent:"24px"}
};
export function TreeDemo(){
 const [palette,setPalette]=React.useState("midnight");
 const [compact,setCompact]=React.useState(false);
 const [choice,choose]=React.useState(items[0].children[0]);
 const theme={...palettes[palette],rowHeight:compact?"26px":"42px"};
 return h("section",{className:"tree-demo",id:"tree-view"},
  h("h2",null,"Tree View"),
  h("p",null,"Expand folders, select an item, or navigate with arrows and type by name. Change the skin without losing your place."),
  h("div",{className:"tree-controls"},
   h("label",null,"Tree theme ",h("select",{value:palette,onChange:e=>setPalette(e.target.value)},
    h("option",{value:"midnight"},"Midnight"),h("option",{value:"light"},"Light"),h("option",{value:"terminal"},"Terminal"))),
   h("label",null,h("input",{type:"checkbox",checked:compact,onChange:e=>setCompact(e.target.checked)})," Compact rows")),
  h("div",{className:"tree-demo-grid"},
   h(TreeView,{nodes:items,label:"Example library",defaultExpandedIds:["docs"],selectedId:choice.id,theme,showGuides:true,onSelect:choose}),
   h("aside",{"aria-live":"polite"},h("div",{className:"tree-demo-kicker"},"Selected item"),h("h3",null,choice.label),h("p",null,choice.data??"Category. Expand its arrow to browse children.")))
 );
}
