import React,{useState} from "react";
import {EditableList} from "dear-imreact";

const h=React.createElement;
const items=[{id:"draft",name:"Draft"},{id:"final",name:"Final"}];
export default function Example(){
  const [open,setOpen]=useState(false);
  const [selectedId,setSelected]=useState("draft");
  return h(React.Fragment,null,
    h("button",{type:"button",onClick:()=>setOpen(value=>!value)},open?"Close from outside":"Open from outside"),
    h("div",{style:{marginTop:10}},h(EditableList,{
      label:"Saved versions",items,getItemId:item=>item.id,renderItem:item=>item.name,
      collapsible:true,open,onOpenChange:setOpen,selectedId,onSelectionChange:setSelected
    })),
    h("p",{role:"status"},"Selected ID: "+(selectedId??"none"))
  );
}
