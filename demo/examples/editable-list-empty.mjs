import React,{useRef,useState} from "react";
import {EditableList} from "dear-imreact";

const h=React.createElement;
export default function Example(){
  const nextId=useRef(1);
  const [items,setItems]=useState([]);
  return h(EditableList,{
    label:"Review inbox",items,getItemId:item=>item.id,renderItem:item=>item.name,
    addLabel:"Queue a review",emptyText:"Nothing queued. Use + to add a review.",
    onAdd:()=>{
      const id=String(nextId.current++);
      setItems(previous=>[...previous,{id,name:"Review "+id}]);
    }
  });
}
