import React,{useState} from "react";
import {QuickActions} from "dear-imreact";

const h=React.createElement;
export default function Example(){
  const [message,setMessage]=useState("No action yet.");
  return h(React.Fragment,null,
    h(QuickActions,{label:"Preview actions",actions:[
      {id:"save",label:"Save preview",icon:"↓",onAction:()=>setMessage("Save action selected.")},
      {id:"info",label:"Preview details",icon:"ⓘ",onAction:()=>setMessage("Details action selected.")}
    ]},h("div",{style:{border:"1px dashed currentColor",borderRadius:8,padding:"14px 46px 14px 14px"}},
      "Plain content can have a rail, too.")),
    h("p",{role:"status"},message)
  );
}
