import {useState} from "react";
import {FloatingItemPicker} from "dear-imreact";

const colors=[
 ["Northlight","#111735","#60dbc6"],["Copper Dunes","#291917","#f1a767"],
 ["Deep Current","#0d2338","#65b9ef"],["Iris Drift","#201639","#b28afa"],
 ["Lantern Mist","#20231d","#e2d071"],["Rose Horizon","#301827","#f199b4"],
 ["Glacier","#122c31","#8de1ec"],["Silver Night","#192332","#9ac4ed"],
 ["Peacock","#082729","#52d1a5"],["Blue Hour","#19284a","#748af0"],
 ["Twilight","#2a183f","#db8cdc"],["Forest Floor","#172e20","#9bd475"],
];
const sections=[{id:"backgrounds",items:[
 {value:"none",label:"None"},
 ...colors.map(([label,night,light],index)=>({value:"scene-"+index,label,night,light,index})),
]}];

function BackgroundArtwork({item,motionAllowed}){
 if(item.value==="none")return null;
 const n=item.index;
 return <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true" data-demo-motion={motionAllowed?"playing":"still"}>
  <rect width="320" height="180" fill={item.night}/>
  <circle cx={234-n*5} cy={63+n%4*6} r={36+n%3*5} fill={item.light} opacity=".15"/>
  <path d="M-55 143C14 68 82 61 142 114S258 167 382 71V211H-55Z" fill={item.light} opacity=".24">
   {motionAllowed&&<animateTransform attributeName="transform" type="translate" values="-20 8;18 -9;-20 8" dur={(6+n%4)+"s"} repeatCount="indefinite"/>}
  </path>
  <path d="M-40 164C38 110 99 181 169 126S254 42 362 90" fill="none" stroke={item.light} strokeWidth="2" opacity=".8">
   {motionAllowed&&<animateTransform attributeName="transform" type="translate" values="0 5;-16 -8;0 5" dur={(7+n%3)+"s"} repeatCount="indefinite"/>}
  </path>
  {Array.from({length:16},(_,i)=><circle key={i} cx={15+(i*41+n*19)%291} cy={15+(i*27+n*11)%138} r={i%4===0?1.8:1} fill={item.light} opacity={.25+i%5*.12}>
   {motionAllowed&&<animate attributeName="opacity" values=".22;.9;.22" begin={i*.2+"s"} dur={(2+i%4)+"s"} repeatCount="indefinite"/>}
  </circle>)}
 </svg>;
}

export default function AnimatedBackgroundPickerDemo(){
 const [selected,setSelected]=useState("scene-0");
 return <div style={{maxWidth:"36rem"}}>
  <FloatingItemPicker label="Background Animation" presentation="media" searchable
   value={selected} sections={sections} onPick={setSelected}
   renderItemPreview={(item,{motionAllowed})=>item.value==="none"?null:<BackgroundArtwork key={item.value+":"+motionAllowed} item={item} motionAllowed={motionAllowed}/>}/>
 </div>;
}
