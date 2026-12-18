import React from "react";
import {ColorPicker, FloatingItemPicker, VolumeMeter} from "dear-imreact";

function imageBackground(pattern, color){
 return 'url("data:image/svg+xml,'+encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="150"><defs><pattern id="p" patternUnits="userSpaceOnUse" width="20" height="20">' +
  pattern+'</pattern></defs><rect width="320" height="150" fill="'+color+'"/><rect width="320" height="150" fill="url(#p)"/></svg>'
 )+'")';
}
const sampleImages = {
 steel: {label:"Brushed steel", image:imageBackground('<path d="M0 20L20 0 M-10 10L10 -10 M10 30L30 10" stroke="#9eafb9" stroke-opacity=".19"/>',"#263942")},
 circuit: {label:"Circuit traces", image:imageBackground('<path d="M-3 5H8L15 12H22 M4 0V9L13 18V23" fill="none" stroke="#6fe5b4" stroke-opacity=".28"/><circle cx="8" cy="5" r="1.6" fill="#a8ead1"/>',"#102e2b")},
 speckle: {label:"Speckled resin", image:imageBackground('<circle cx="3" cy="7" r="1" fill="#ded4c2" opacity=".4"/><circle cx="14" cy="16" r="1.2" fill="#957754"/><circle cx="18" cy="3" r=".8" fill="#efe0cb" opacity=".25"/>',"#362a29")},
};

const sampleSections = [{id:"face-textures",items:Object.entries(sampleImages).map(([value, item])=>({
 value, label:item.label, preview:<span style={{display:"block",width:"100%",minHeight:32,backgroundImage:item.image,backgroundSize:"cover",borderRadius:4}}/>,
}))}];

function LiveFaceCanvas(){
 const canvas = React.useRef(null);
 React.useEffect(() => {
   const node = canvas.current;
   const ctx = node?.getContext("2d");
   if(!ctx) return;
   const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
   let request = 0, last = -Infinity;
   function draw(time){
     const w = node.width, h = node.height;
     ctx.fillStyle = "#071a21";
     ctx.fillRect(0,0,w,h);
     const center = h*(.52+.32*Math.sin(time*.0018));
     const sweep = ctx.createLinearGradient(0,center-26,0,center+26);
     sweep.addColorStop(0,"transparent");
     sweep.addColorStop(.5,"#157b88");
     sweep.addColorStop(1,"transparent");
     ctx.fillStyle = sweep;
     ctx.fillRect(0,0,w,h);
     ctx.fillStyle = "#4ce8bd29";
     for(let i=0;i<24;i++){
       const height = 10 + 76*Math.abs(Math.sin(time*.003 + i*.46)*Math.cos(time*.0014 + i*.19));
       ctx.fillRect(5+i*13,h-height,7,height);
     }
     ctx.fillStyle = "#050e1690";
     for(let y=0;y<h;y+=4)ctx.fillRect(0,y,w,1);
   }
   function frame(time){
     if(!document.hidden && time-last>=33){draw(time);last=time;}
     request=requestAnimationFrame(frame);
   }
   function update(){
     cancelAnimationFrame(request);
     draw(0);
     if(!reduced.matches)request=requestAnimationFrame(frame);
   }
   update();
   reduced.addEventListener("change",update);
   return () => {cancelAnimationFrame(request);reduced.removeEventListener("change",update);};
 },[]);
 return <canvas ref={canvas} width="320" height="150"/>;
}

export default function VolumeMeterDemo(){
 const [level,setLevel]=React.useState(.35);
 const [variant,setVariant]=React.useState("needle");
 const [theme,setTheme]=React.useState("inherit");
 const [face,setFace]=React.useState("default");
 const [faceColor,setFaceColor]=React.useState("#23404c");
 const [source,setSource]=React.useState("built-in");
 const [image,setImage]=React.useState("steel");
 const [needleColor,setNeedleColor]=React.useState();
 const hasNeedle=["needle","tuner","speedometer","ham-radio"].includes(variant);
 return <div style={{display:"grid",gap:10,maxWidth:320}}>
   <VolumeMeter level={level} onLevelChange={setLevel}
     label={variant.startsWith("color-") ? "Demo volume" : "Voice level"} variant={variant} theme={theme} face={source==="built-in"?face:"ice"}
     faceColor={source==="color"?faceColor:undefined} faceImage={source==="image"?sampleImages[image].image:undefined}
     faceContent={source==="canvas"?<LiveFaceCanvas/>:undefined} needleColor={needleColor}/>
   <label>Meter style <select value={variant} onChange={e=>setVariant(e.target.value)}>
     <option value="needle">Needle</option><option value="bar">Bar</option><option value="segments">Segments</option>
     <option value="tuner">Radio tuner</option><option value="speedometer">Speedometer</option><option value="ham-radio">Ham Radio</option>
     <option value="color-horizontal">Color Meter (Horizontal)</option><option value="color-vertical">Color Meter (Vertical)</option>
   </select></label>
   <label>Sample level <input type="range" min="0" max="1" step=".01" value={level} onChange={e=>setLevel(Number(e.target.value))}/></label>
   <label>Meter theme <select value={theme} onChange={e=>setTheme(e.target.value)}>
     <option value="inherit">Follow catalog</option><option value="light">Light</option><option value="dark">Dark</option>
   </select></label>
   {hasNeedle && <div style={{display:"flex",alignItems:"center",gap:8,flexWrap:"wrap"}}>
     <ColorPicker label="Needle color" layout="compact" value={needleColor??(variant==="ham-radio"?"#56f07c":"#8f2721")} onChange={setNeedleColor}/>
     {needleColor!=null && <button type="button" onClick={()=>setNeedleColor(undefined)}>Reset needle color</button>}
   </div>}
   <label>Background source <select value={source} onChange={e=>setSource(e.target.value)}>
     <option value="built-in">Built-in finish</option><option value="color">Custom color</option>
     <option value="image">Sample image</option><option value="canvas">Live canvas</option>
   </select></label>
   {source==="built-in" && <label>Meter face <select value={face} onChange={e=>setFace(e.target.value)}>
     <option value="default">Original (follows meter style)</option><option value="amber">Classic amber</option>
     <option value="phosphor">Green phosphor</option><option value="ice">Ice-blue backlight</option>
     <option value="ruby">Ruby glow</option><option value="matte">Matte graphite</option>
     <option value="plastic-black">Black plastic</option><option value="plastic-yellow">Yellowed plastic</option><option value="plastic-white">White plastic</option>
   </select></label>}
   {source==="color" && <ColorPicker label="Face color" layout="compact" value={faceColor} onChange={setFaceColor}/>}
   {source==="image" && <FloatingItemPicker label="Sample texture" value={image} sections={sampleSections} onPick={setImage} variant="cards"/>}
   <small>Drag either Color Meter or use the arrow keys. The demo changes a sample value, not system audio.</small>
 </div>;
}
