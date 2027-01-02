import {useEffect,useRef,useState} from "react";
import {ItemPickerAppearancePreview,mountItemPicker} from "dear-imreact";

const entries=[
 {group:"themes",value:"dark",label:"Dark theme",art:{kind:"theme",background:"#111827",surface:"#1d293b",text:"#f0f6ff",accent:"#78baff",secondary:"#f0b86e"}},
 {group:"themes",value:"light",label:"Light theme",art:{kind:"theme",background:"#f8fbff",surface:"#e3edfa",text:"#192940",accent:"#1e62b4",secondary:"#9a4d00"}},
 {group:"layouts",value:"workspace",label:"Workspace layout",art:{kind:"layout",layout:"workspace"}},
 {group:"layouts",value:"login",label:"Sign-in layout",art:{kind:"layout",layout:"login"}},
 {group:"menus",value:"underline",label:"Underline menu",art:{kind:"menu-style",style:"underline"}},
 {group:"menus",value:"solid",label:"Solid menu",art:{kind:"menu-style",style:"solid"}},
];
export default function Example(){
 const host=useRef(null),mounted=useRef(null);
 const [value,setValue]=useState("dark"),[visible,setVisible]=useState(true),[disabled,setDisabled]=useState(false);
 useEffect(()=>{
  const p=document.createElement("p");p.textContent="Host fallback content";
  const el=host.current;el.append(p);
  return()=>p.remove();
 },[]);
 useEffect(()=>{
  const props={value,label:"Appearance",disabled,searchable:true,
   sections:[["themes","Themes"],["layouts","Layouts"],["menus","Menu highlights"]].map(([id,label])=>({id,label,
    items:entries.filter(e=>e.group===id).map(e=>({value:e.value,label:e.label,preview:<ItemPickerAppearancePreview appearance={e.art}/>}))})),
   onPick:setValue};
  if(!visible)return;
  if(mounted.current)mounted.current.update(props);
  else mounted.current=mountItemPicker(host.current,props);
 },[value,disabled,visible]);
 useEffect(()=>{
  if(!visible){mounted.current?.dispose();mounted.current=null;}
 },[visible]);
 useEffect(()=>()=>{mounted.current?.dispose();mounted.current=null;},[]);
 return <div>
  <label><input type="checkbox" checked={visible} onChange={e=>setVisible(e.target.checked)}/> Use mounted picker</label>{" "}
  <label><input type="checkbox" checked={disabled} onChange={e=>setDisabled(e.target.checked)}/> Lock choices</label>
  <div ref={host} data-demo="item-picker-host" style={{marginTop:10}}/>
  <p role="status">Selected appearance: {entries.find(e=>e.value===value)?.label}</p>
 </div>;
}
