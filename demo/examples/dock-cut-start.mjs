import React,{useState} from "react";
import {Workspace,stack,lightTheme} from "dear-imreact";

const h=React.createElement;
const tabs=["outline","notes","history"];
const panels={
  outline:{title:"Outline",content:"A fixed tab for navigating the project."},
  notes:{title:"Notes",closable:true,content:"A closable notes tab."},
  history:{title:"History",content:"A fixed tab for recent changes."}
};
const theme={...lightTheme,tabRadius:"0px"};
export default function Example(){
  const start=()=>stack("review",tabs);
  const [layout,setLayout]=useState(start);
  return h(React.Fragment,null,
    h("button",{type:"button",onClick:()=>setLayout(start())},"Reset tabs"),
    h("div",{style:{height:140,marginTop:10}},h(Workspace,{layout,onLayoutChange:setLayout,panels,theme,tabShape:"cut-start"})));
}
