import React,{useLayoutEffect,useRef,useState} from "react";
import {createWindowChrome,Modal} from "dear-imreact";
export default function FloatingChromeDemo(){
 const host=useRef(null),chrome=useRef(null),show=useRef(null);
 const [mode,setMode]=useState("normal");
 useLayoutEffect(()=>{
   chrome.current=createWindowChrome(host.current,{title:"Notes"},{variant:"floating-widget",resize:false,
    onAction:action=>{
     setMode(({minimize:"minimized",maximize:"maximized",restore:"normal",close:"closed"})[action]);
     if(action==="minimize"||action==="close")requestAnimationFrame(()=>show.current?.focus());
    }});
   chrome.current.body.textContent="This is a nonmodal window. The caller owns layout and visibility.";
   return ()=>{host.current?.replaceChildren();chrome.current=null;};
 },[]);
 useLayoutEffect(()=>{chrome.current?.update({title:"Notes",maximized:mode==="maximized",hidden:mode==="minimized"||mode==="closed"});},[mode]);
 return <div className="demo-window-tools">
   <button ref={show} type="button" onClick={()=>setMode("normal")}>{mode==="minimized"?"Restore window":"Show window"}</button>
   <div className="demo-window-frame"><section ref={host}/></div>
 </div>;
}
export function CaptionDemo(){
 const [open,setOpen]=useState(false),[max,setMax]=useState(false);
 return <><button type="button" onClick={()=>setOpen(true)}>Open caption dialog</button>
   <Modal className="demo-native-caption" title="Settings demo" open={open} onOpenChange={setOpen} headerVariant="window-caption"
    maximized={max} onMaximizedChange={setMax}>
    <p>Native Modal behavior with optional shared caption controls. This is not a floating window.</p>
   </Modal></>;
}
