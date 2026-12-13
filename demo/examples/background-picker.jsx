import React,{useState} from "react";
import {FloatingItemPicker} from "dear-imreact";

function ImageArt(){
 return <svg viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
   <path fill="#8bb4d2" d="M0 0h160v90H0z"/><circle fill="#ffe0a8" cx="110" cy="26" r="12"/>
   <path fill="#465e86" d="m0 72 37-51 34 46 31-24 58 36v11H0z"/>
   <path fill="#224762" d="m0 65 54-20 38 25 68-17v37H0z"/>
   <path fill="#144051" d="m0 81 70-17 50 14 40-7v19H0z"/>
 </svg>;
}

function Art({kind,scene=false}){
 return <span className={"demo-picker-art"+(scene?" demo-picker-art-scene":"")} data-art={kind} aria-hidden="true">
   {kind==="ridge"&&<ImageArt/>}
 </span>;
}

const backgrounds=[
 {value:"aurora",label:"Aurora drift",description:"Animated gradient",preview:<Art kind="aurora"/>},
 {value:"ridge",label:"Evening ridge",description:"Still illustration",preview:<Art kind="ridge"/>},
 {value:"paper",label:"Graph paper",description:"Still pattern",preview:<Art kind="paper"/>}
];

export default function BackgroundPickerDemo(){
 const [selected,setSelected]=useState("aurora");
 return <div className="demo-background-picker">
    <FloatingItemPicker label="Background" value={selected} onPick={setSelected} searchable
      sections={[{id:"backgrounds",label:"Backgrounds",items:backgrounds}]}/>
    <Art kind={selected} scene/>
    <p role="status">Selected background: {backgrounds.find(item=>item.value===selected)?.label}</p>
 </div>;
}
