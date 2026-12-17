import React,{useEffect,useRef,useState} from "react";
import {Card} from "dear-imreact";

export default function Canvas3DDemo(){
  const frame=useRef(null), detach=useRef(()=>{});
  const [height,setHeight]=useState(525);
  useEffect(()=>()=>detach.current(),[]);
  function fitPreview(){
    detach.current();
    const el=frame.current, doc=el?.contentDocument, main=doc?.getElementById("root");
    if(!main)return;
    const measure=()=>{
      if(doc.fullscreenElement||document.fullscreenElement===el)return;
      const pixels=Math.ceil(main.getBoundingClientRect().height);
      if(pixels>100)setHeight(Math.min(1400,Math.max(280,pixels)));
    };
    const observer=new ResizeObserver(measure);
    observer.observe(main);
    doc.addEventListener("fullscreenchange",measure);
    detach.current=()=>{observer.disconnect();doc.removeEventListener("fullscreenchange",measure);};
    measure();
  }
  return <Card heading="Live model viewer" media={
    <iframe ref={frame} onLoad={fitPreview} src="./canvas3d-preview.html" title="Live Canvas3D avatar demo" loading="lazy" allow="fullscreen; xr-spatial-tracking"
      style={{display:"block",border:0,width:"100%",height}}/>
  }>Try orbit, model animations and speech-driven mouth movement.</Card>;
}
