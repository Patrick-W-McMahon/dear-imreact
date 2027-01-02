import {useState} from "react";
import {FloatingItemPicker,ItemPickerPreviewVideo,ItemPickerTriggerPreview} from "dear-imreact";
import motionSample from "../media/motion-sample.webm";

const artwork=(color,shine,portrait=false)=>"data:image/svg+xml,"+encodeURIComponent(
 '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180"><rect width="320" height="180" fill="'+color+'"/>'+
 (portrait?'<circle cx="160" cy="72" r="28" fill="'+shine+'"/><path d="M92 171a68 68 0 0 1 136 0" fill="'+shine+'"/>':
 '<circle cx="204" cy="60" r="30" fill="'+shine+'"/><path fill="'+shine+'" opacity=".52" d="M0 150 96 76l56 44 68-30 100 56v34H0z"/>')+'</svg>');
const aurora=artwork("#2a5163","#82f0cf",true),mint=artwork("#142658","#87d4f4",true);
const dunes=artwork("#664137","#ffd9a2"),lake=artwork("#19375d","#a1dff7"),moon=artwork("#312957","#e0c0fa");
const assets={
 avatar:[{value:"av-still",label:"Mint portrait",poster:mint,source:"Installed"},
 {value:"av-glow",label:"Aurora avatar",poster:aurora,source:"Installed",animate:true},
 {value:"av-workspace",label:"Workspace portrait",poster:artwork("#401e4e","#ffc3de",true),source:"Workspace"},
 {value:"av-upload",label:"Imported portrait",poster:artwork("#234141","#e4ed92",true),source:"Mock import"}],
 background:[{value:"bg-dunes",label:"Evening dunes",poster:dunes,source:"Installed"},
 {value:"bg-lake",label:"Lake illustration",poster:lake,source:"Workspace"},
 {value:"bg-clip",label:"Workspace motion clip",poster:moon,video:motionSample,source:"Workspace"},
 {value:"bg-upload",label:"Imported landscape",poster:artwork("#54254f","#fac2ac"),source:"Mock import"}],
};
function DemoMediaCard({kind,title}){
 const data=assets[kind];
 const [value,setValue]=useState(data[0].value),[browse,setBrowse]=useState(false),[uploaded,setUploaded]=useState(false);
 const [notice,setNotice]=useState("");
 const visible=data.filter(o=>o.source==="Installed"||o.source==="Workspace"&&browse||o.source==="Mock import"&&uploaded);
 const items=visible.map(o=>({...o,description:o.source,preview:<img src={o.poster} alt=""/>}));
 const sections=[{id:"assets",label:"Example media",items}];
 return <section aria-label={title+" mock card"} className="demo-item-media-card">
  <h3>{title}</h3>
  <FloatingItemPicker label={title} value={value} sections={sections} onPick={v=>{setValue(v);setNotice("");}}
   renderSelectedPreview={(item,{motionAllowed})=>item.video
    ? <ItemPickerPreviewVideo src={item.video} poster={item.poster} label={item.label} motionAllowed={motionAllowed}/>
    : <div className="demo-item-media-art" data-avatar-motion={item.animate&&motionAllowed||undefined}>
       <img className="di-item-picker-preview-media" src={item.poster} alt={item.label}/></div>}
   contextActions={[
    {id:"browse",label:"Browse workspace",onAction:()=>{setBrowse(true);setNotice("Sample workspace items are now available in the picker.");}},
    {id:"upload",label:"Upload",disabled:uploaded,onAction:()=>{setUploaded(true);setNotice("A sample item was imported. No files were uploaded.");}},
   ]}/>
  <p role="status" className="demo-item-media-status">{notice}</p>
 </section>;
}
const splitChoices=Array.from({length:20},(_,index)=>{
 const label=index===1?"No thumbnail":"Scene "+(index+1),src=index===1?undefined:[dunes,lake,moon][index%3];
 return {value:index,label,src,description:"Sample scene",preview:src?<img src={src} alt=""/>:undefined};
});
function SplitPickerDemo(){
 const [value,setValue]=useState(0),[commits,setCommits]=useState(0);
 return <section className="demo-item-media-card demo-item-media-split" aria-label="Split picker example">
  <h3>Keep open while choosing</h3>
  <p>Compare sample scenes without reopening the picker. The paired media pickers above close after a choice.</p>
  <FloatingItemPicker label="Scene library" value={value} sections={[{id:"scenes",items:splitChoices}]} searchable
   layout="split" closeOnSelect={false}
   onPick={id=>{setValue(id);setCommits(count=>count+1);}}
   renderSelectedPreview={item=>item.src?<img className="di-item-picker-preview-media" src={item.src} alt={item.label}/>:null}/>
  <p role="status">Selected {splitChoices[value].label}. Choices made: {commits}.</p>
 </section>;
}
function SharedRendererPickerDemo(){
 const choices=assets.background;
 const [value,setValue]=useState(choices[0].value);
 const custom=<span style={{display:"inline-block",inlineSize:48,blockSize:48,verticalAlign:"middle"}}><ItemPickerTriggerPreview item={choices.find(o=>o.value===value)} renderItem={renderItem}/></span>;
 function renderItem(item,{surface,motionAllowed}){
  if(surface==="preview"&&item.video)return <ItemPickerPreviewVideo src={item.video} poster={item.poster} label={item.label} motionAllowed={motionAllowed}/>;
  return <img className="di-item-picker-preview-media" src={item.poster} alt=""/>;
 }
 return <section className="demo-item-media-card demo-item-media-split" aria-label="Shared renderer example">
  <h3>One renderer for every surface</h3>
  <FloatingItemPicker label="Shared background" value={value} sections={[{id:"backgrounds",label:"Backgrounds",items:choices}]}
   onPick={setValue} renderItem={renderItem} triggerAppearance="square" layout="split" closeOnSelect={false}/>
  <p>Application-owned trigger preview: {custom}</p>
 </section>;
}
export default function MediaItemPickerDemo(){
 return <div className="demo-item-media"><DemoMediaCard kind="avatar" title="Avatar"/><DemoMediaCard kind="background" title="Background"/>
  <SplitPickerDemo/><SharedRendererPickerDemo/>
  <p>Sample media only. Browse and Upload illustrate host actions without accessing files.</p></div>;
}
