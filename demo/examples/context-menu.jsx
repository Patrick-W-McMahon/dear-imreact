import React,{useState} from "react";
import {ContextMenu} from "dear-imreact";

export default function Example(){
  const [pinned,setPinned]=useState(false);
  const [copies,setCopies]=useState(0);
  const [lastAction,setLastAction]=useState("No actions yet");
  const actions=[
    {id:"pin",label:pinned?"Unpin card":"Pin card",onSelect:()=>{
      setPinned(!pinned);setLastAction(pinned?"Card unpinned":"Card pinned");
    }},
    {id:"archive",label:"Archive card",disabled:true,onSelect:()=>{}},
    {id:"duplicate",label:"Duplicate card",onSelect:()=>{
      setCopies(count=>count+1);setLastAction("Card duplicated");
    }},
  ];
  return <div style={{display:"grid",gap:12}}>
    <ContextMenu label="Asset card actions" items={actions}>
      <div style={{padding:"1rem",border:"1px dashed currentColor",borderRadius:10}}>
        <strong>Environment palette {pinned?" · Pinned":""}</strong>
        <p>Right-click this card or focus it and press Shift+F10.</p>
      </div>
    </ContextMenu>
    <output aria-live="polite">{lastAction} · {copies} {copies===1?"copy":"copies"}</output>
  </div>;
}
