import {useEffect,useMemo,useState} from "react";
import {Canvas2D} from "dear-imreact";

const cell=(x)=>({x,y:0,width:32,height:32});
const blink={frames:[cell(0),cell(32)],framesPerSecond:2};
function makeAtlas(){
  const atlas=document.createElement("canvas");
  atlas.width=96; atlas.height=32;
  const draw=atlas.getContext("2d");
  for(let i=0;i<2;i++){
    const x=i*32;
    draw.fillStyle="#173131";draw.fillRect(x+2,20,28,10);
    draw.fillStyle="#54e4b2";draw.fillRect(x+5,8,24,14);
    draw.fillStyle="#a7f9ef";draw.fillRect(x+16,3,10,8);
    draw.fillStyle=i===0?"#d5fef4":"#efad65";draw.fillRect(x+25,13,5,4);
    draw.fillStyle="#94afc7";draw.fillRect(x+6,23,5,5);draw.fillRect(x+20,23,5,5);
  }
  draw.fillStyle="#8363af";draw.fillRect(77,12,5,19);
  draw.fillStyle="#caa3ff";draw.fillRect(68,6,23,10);
  draw.fillStyle="#fff0c2";draw.fillRect(74,4,11,6);
  return atlas;
}

export default function Canvas2DDemo(){
  const [atlas,setAtlas]=useState(null),[paused,setPaused]=useState(false),[selected,setSelected]=useState("scout");
  const [positions,setPositions]=useState({scout:48,beacon:145});
  useEffect(()=>{setAtlas(makeAtlas());},[]);
  const sprites=useMemo(()=>atlas?[
    {id:"scout",x:positions.scout,y:43,width:62,height:62,source:atlas,layer:1,interactive:true,animations:{blink},animation:"blink"},
    {id:"beacon",x:positions.beacon,y:40,width:54,height:65,source:atlas,layer:2,interactive:true,crop:cell(64)},
  ]:[],[atlas,positions]);
  const move=(delta)=>setPositions(prev=>({...prev,[selected]:Math.max(3,Math.min(235,prev[selected]+delta))}));
  return <div>
    <p>Click a sprite, or select and move one with the buttons.</p>
    <div role="group" aria-label="Sprite controls">
      <button type="button" aria-pressed={selected==="scout"} onClick={()=>setSelected("scout")}>Select Scout</button>{" "}
      <button type="button" aria-pressed={selected==="beacon"} onClick={()=>setSelected("beacon")}>Select Beacon</button>{" "}
      <button type="button" onClick={()=>move(-12)}>Move left</button>{" "}
      <button type="button" onClick={()=>move(12)}>Move right</button>{" "}
      <button type="button" onClick={()=>setPaused(value=>!value)}>{paused?"Resume animation":"Pause animation"}</button>
    </div>
    <p>Selected: {selected==="scout"?"Scout":"Beacon"}</p>
    <Canvas2D label="A teal Scout rover and purple Beacon on a rocky plain" width={300} height={120}
      sprites={sprites} paused={paused} onHit={hit=>setSelected(hit.id)}
      style={{background:"linear-gradient(#26344d 0 59%, #534958 60% 100%)",imageRendering:"pixelated"}}/>
  </div>;
}
