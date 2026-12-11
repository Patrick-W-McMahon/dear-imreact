import React,{useState} from "react";
import {QuickActions} from "dear-imreact";

const h=React.createElement;
export default function Example(){
  const [muted,setMuted]=useState(false);
  return h(QuickActions,{label:"Notification actions",presentation:"overlay",actions:[
    {id:"mute",label:"Mute notifications",icon:"◐",pressed:muted,onAction:()=>setMuted(value=>!value)},
    {id:"archive",label:"Archive (unavailable)",icon:"▣",disabled:true,onAction:()=>{}}
  ]},h("div",{style:{border:"1px solid currentColor",borderRadius:6,minHeight:78,padding:"12px 42px 12px 12px"}},
    h("strong",null,"Release alerts"),
    h("div",{role:"status"},muted?"Notifications muted":"Notifications on")));
}
