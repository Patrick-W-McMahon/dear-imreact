import React, {useRef,useState} from "react";
import {EditableList} from "dear-imreact";

const h=React.createElement;
export default function Example(){
  const nextId=useRef(3);
  const [items,setItems]=useState([
    {id:"1",name:"Landing page"},
    {id:"2",name:"Keyboard shortcuts"}
  ]);
  return h(EditableList,{
    label:"Project checklist",
    items,getItemId:item=>item.id,renderItem:item=>item.name,
    onAdd:()=>{
      const id=String(nextId.current++);
      setItems(previous=>[...previous,{id,name:"New task "+id}]);
    },
    onRemove:item=>setItems(previous=>previous.filter(entry=>entry.id!==item.id))
  });
}
