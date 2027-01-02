import React,{useEffect,useState} from "react";
import {LiveVolumeMeter} from "dear-imreact";

export default function Example(){
 const [source]=useState(()=>new EventTarget());
 const [sending,setSending]=useState(false);
 const [context,setContext]=useState(1);
 useEffect(()=>{
  if(!sending)return;
  let step=0;
  const timer=setInterval(()=>{
   step++;
   source.dispatchEvent(new CustomEvent("sample-level",{detail:{level:.25+.65*Math.abs(Math.sin(step/3)),label:"Sample level"}}));
  },100);
  return()=>clearInterval(timer);
 },[sending,source]);
 return <div style={{display:"grid",gap:10,maxWidth:320}}>
  <LiveVolumeMeter eventName="sample-level" source={source} contextKey={context} defaultVariant="bar"/>
  <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
   <button type="button" onClick={()=>setSending(v=>!v)}>{sending?"Stop sample feed":"Start sample feed"}</button>
   <button type="button" onClick={()=>setContext(v=>v+1)}>Switch context</button>
  </div>
  <small>Synthetic sample levels only. Stop the feed to see the reading clear automatically.</small>
 </div>;
}
