import React, {useRef,useState} from "react";
import {EditableList} from "dear-imreact";

const h=React.createElement;
export default function Example(){
  const nextId=useRef(3);
  const [items,setItems]=useState([
    {id:"1",name:"Draft export"},
    {id:"2",name:"Thumbnail"}
  ]);
  return h(EditableList,{
    label:"Export queue",variant:"header",collapsible:true,
    items,getItemId:item=>item.id,renderItem:item=>item.name,
    onAdd:()=>{
      const id=String(nextId.current++);
      setItems(previous=>[...previous,{id,name:"Export "+id}]);
    },
    onRemove:item=>setItems(previous=>previous.filter(entry=>entry.id!==item.id))
  });
}
