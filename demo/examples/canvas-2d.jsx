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

function AtlasScene({paused}){
  const [atlas,setAtlas]=useState(null),[selected,setSelected]=useState("scout");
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
      <button type="button" onClick={()=>move(12)}>Move right</button>
    </div>
    <p>Selected: {selected==="scout"?"Scout":"Beacon"}</p>
    <Canvas2D label="A teal Scout rover and purple Beacon on a rocky plain" width={300} height={120}
      sprites={sprites} paused={paused} onHit={hit=>setSelected(hit.id)}
      style={{background:"linear-gradient(#26344d 0 59%, #534958 60% 100%)",imageRendering:"pixelated"}}/>
  </div>;
}

const sceneChoices=[["atlas","Atlas Sprites"],["particles","Particle Playground"],["orb","Glowing Orb"]];
const WIDTH=320,HEIGHT=160;
const swatches={Jade:["#57ffd9","#66b7ff"],Solar:["#ffce76","#ff816e"],Violet:["#f1a4ff","#9c99ff"]};

function sheet(size,count,paint){
  const canvas=document.createElement("canvas"), cols=8;
  canvas.width=cols*size; canvas.height=Math.ceil(count/cols)*size;
  const ctx=canvas.getContext("2d"),frames=[];
  if(!ctx)return null;
  for(let i=0;i<count;i++){
    const x=(i%cols)*size,y=Math.floor(i/cols)*size;
    frames.push({x,y,width:size,height:size});
    ctx.save();ctx.translate(x,y);ctx.beginPath();ctx.rect(0,0,size,size);ctx.clip();
    paint(ctx,i/count,i);ctx.restore();
  }
  return {canvas,frames};
}

function dots(){
  const canvas=document.createElement("canvas");
  canvas.width=WIDTH;canvas.height=HEIGHT;
  const ctx=canvas.getContext("2d");
  if(!ctx)return canvas;
  for(let i=0;i<62;i++){
    const x=(i*137+17)%WIDTH,y=(i*79+7)%HEIGHT;
    ctx.fillStyle=i%4===0?"#adccea7d":"#7395ba3f";
    ctx.fillRect(x,y,i%9===0?2:1,i%9===0?2:1);
  }
  return canvas;
}

function glow(ctx,x,y,r,color){
  const gradient=ctx.createRadialGradient(x,y,0,x,y,r);
  gradient.addColorStop(0,color);gradient.addColorStop(1,color.slice(0,7)+"00");
  ctx.fillStyle=gradient;ctx.fillRect(x-r,y-r,r*2,r*2);
}

function makeParticles(colors){
  return sheet(116,32,(ctx,t)=>{
    const progress=Math.pow(t,.63),fade=Math.pow(1-t,1.3);
    glow(ctx,58,58,21+t*19,colors[0]+Math.round(120*fade).toString(16).padStart(2,"0"));
    for(let i=0;i<36;i++){
      const a=i*2.39996,dist=6+progress*(22+(i*13%23));
      const x=58+Math.cos(a)*dist,y=58+Math.sin(a)*dist+t*t*12;
      ctx.globalAlpha=fade;ctx.strokeStyle=colors[i%2];ctx.lineWidth=i%4===0?1.7:.85;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-Math.cos(a)*8,y-Math.sin(a)*8);ctx.stroke();
      ctx.fillStyle=i%6===0?"#fff6db":colors[i%2];ctx.fillRect(x-1,y-1,i%4===0?2.4:1.5,i%4===0?2.4:1.5);
    }
  });
}

function makeOrb(colors){
  return sheet(144,32,(ctx,t)=>{
    const phase=t*Math.PI*2,breathe=Math.sin(phase);
    glow(ctx,72,72,64,colors[1]+"62");
    glow(ctx,72,72,32+breathe*2,colors[0]+"c8");
    glow(ctx,72,72,13,"#eefeffbd");
    for(let i=0;i<3;i++){
      ctx.save();ctx.translate(72,72);ctx.rotate(-.67+i*.66);
      ctx.strokeStyle=colors[i%2]+"80";ctx.lineWidth=1;
      ctx.beginPath();ctx.ellipse(0,0,48+i*5,20+i*3,0,0,Math.PI*2);ctx.stroke();
      const a=phase*(i===1?-1:1)+i*2.1,x=Math.cos(a)*(48+i*5),y=Math.sin(a)*(20+i*3);
      glow(ctx,x,y,9,colors[i%2]+"d7");ctx.fillStyle="#efffff";ctx.fillRect(x-1,y-1,2,2);
      ctx.restore();
    }
    ctx.strokeStyle=colors[0]+"68";ctx.setLineDash([1,5]);
    ctx.beginPath();ctx.arc(72,72,63,0,2*Math.PI);ctx.stroke();
  });
}

function AnimatedScene({scene,paused}){
  const [palette,setPalette]=useState("Jade"),[burst,setBurst]=useState({x:160,y:80,serial:0});
  const [assets,setAssets]=useState(null);
  useEffect(()=>{
    setAssets({field:dots(),sheet:(scene==="particles"?makeParticles:makeOrb)(swatches[palette])});
  },[scene,palette]);
  const particles=scene==="particles";
  const burstAt=(x,y)=>setBurst(old=>({
    x:Math.round(Math.max(25,Math.min(WIDTH-25,x))),
    y:Math.round(Math.max(20,Math.min(HEIGHT-20,y))),serial:old.serial+1
  }));
  const sprites=useMemo(()=>{
    if(!assets?.sheet)return [];
    const {field,sheet:{canvas,frames}}=assets;
    const size=particles?116:144;
    return [
      {id:"sky",x:0,y:0,width:WIDTH,height:HEIGHT,source:field,interactive:particles},
      {id:particles?"burst-"+burst.serial:"orb",x:(particles?burst.x:WIDTH/2)-size/2,
       y:(particles?burst.y:HEIGHT/2)-size/2,width:size,height:size,source:canvas,layer:1,
       animations:{pulse:{frames,framesPerSecond:particles?20:16}},animation:"pulse"}
    ];
  },[assets,particles,burst]);
  return <>
    <p>{particles?"Click the starfield to move the repeating burst, or use a launch button.":"A luminous core with three offset orbital rings. Change the palette to see all layers recolor."}</p>
    <div role="group" aria-label={particles?"Particle controls":"Orb controls"}
      style={{display:"flex",flexWrap:"wrap",gap:".45rem",marginBottom:".7rem"}}>
      <label>Palette <select value={palette} onChange={event=>setPalette(event.target.value)}>
        {Object.keys(swatches).map(name=><option key={name}>{name}</option>)}
      </select></label>
      {particles&&[["Launch left",65],["Launch center",160],["Launch right",255]].map(([label,x])=>
        <button key={label} type="button" onClick={()=>burstAt(x,80)}>{label}</button>)}
    </div>
    <Canvas2D label={particles?"Starfield with a colored particle burst":"Glowing core with orbiting lights"}
      width={WIDTH} height={HEIGHT} sprites={sprites} paused={paused}
      onHit={particles?({x,y})=>burstAt(x,y):undefined}
      style={{background:"radial-gradient(ellipse at 52% 45%,#162943,#080f21 73%)",borderRadius:8,cursor:particles?"crosshair":undefined}}/>
  </>;
}

export default function Canvas2DDemo(){
  const [scene,setScene]=useState("atlas"),[paused,setPaused]=useState(false);
  return <div>
    <div role="group" aria-label="Canvas2D scenes" style={{display:"flex",flexWrap:"wrap",gap:".45rem"}}>
      {sceneChoices.map(([id,label])=><button key={id} type="button" aria-pressed={scene===id}
        onClick={()=>setScene(id)}>{label}</button>)}
      <button type="button" aria-pressed={paused} onClick={()=>setPaused(value=>!value)}>Pause animation</button>
    </div>
    {scene==="atlas"?<AtlasScene paused={paused}/>:<AnimatedScene key={scene} scene={scene} paused={paused}/>}
  </div>;
}
