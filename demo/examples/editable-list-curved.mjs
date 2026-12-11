import React, {useRef,useState} from "react";
import {EditableList} from "dear-imreact";

const h=React.createElement;
export default function Example(){
  const nextId=useRef(3);
  const [items,setItems]=useState([
    {id:"1",name:"Background"},
    {id:"2",name:"Foreground"}
  ]);
  return h(EditableList,{
    label:"Layer list",variant:"tabbed",trayJoin:"curved",
    items,getItemId:item=>item.id,renderItem:item=>item.name,
    onAdd:()=>{
      const id=String(nextId.current++);
      setItems(previous=>[...previous,{id,name:"New layer "+id}]);
    },
    onRemove:item=>setItems(previous=>previous.filter(entry=>entry.id!==item.id))
  });
}
