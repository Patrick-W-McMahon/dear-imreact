import React from "react";
import {CollapsiblePanel,lightPanelTheme} from "../dist/index.js";
const h=React.createElement;
const groups=[["Document types","Guide","Reference","Checklist"],["File types","PDF","Text","HTML"]];
export function PanelDemo(){
 const [light,setLight]=React.useState(false);
 const theme=light?{...lightPanelTheme,maxBodyHeight:"10rem"}:{maxBodyHeight:"10rem"};
 return h("section",{id:"collapsible-panel",className:"tree-demo"},
  h("h2",null,"Collapsible Panel"),
  h("p",null,"Select a filter, close its panel, and open it again. Your choices stay put."),
  h("button",{className:"reset",type:"button","aria-pressed":light,onClick:()=>setLight(!light)},"Light panels"),
  h("div",{className:"panel-demo-grid"},groups.map(([name,...options])=>h(CollapsiblePanel,{key:name,title:name,theme,landmark:true},
   h("div",{className:"panel-demo-options"},options.map(option=>h("label",{key:option},
    h("input",{type:"checkbox"})," ",option)))))));
}
