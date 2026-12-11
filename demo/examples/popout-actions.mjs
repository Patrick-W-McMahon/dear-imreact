import React,{useState} from "react";
import {QuickActions} from "dear-imreact";

const h=React.createElement;
export default function Example(){
  const [saved,setSaved]=useState(false);
  return h(QuickActions,{label:"Pop-out actions",presentation:"adjacent",actions:[
    {id:"pin",label:"Pin note",icon:"◆",pressed:saved,onAction:()=>setSaved(value=>!value)}
  ]},
    h("section",{"aria-label":"Note preview",style:{
      minHeight:98,padding:"14px 44px 14px 14px",border:"1px solid #7893b8",
      borderRadius:7,background:"#244664",color:"#f5fbff"
    }},
      h("strong",null,"Note preview"),
      h("div",{role:"status"},saved?"Note pinned":"Rail opens outside the panel."))
  );
}
