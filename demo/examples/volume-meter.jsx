import React from "react";
import {VolumeMeter} from "dear-imreact";
export default function VolumeMeterDemo(){
 const [level,setLevel]=React.useState(.35),[variant,setVariant]=React.useState("needle"),[theme,setTheme]=React.useState("inherit");
 return <div style={{display:"grid",gap:10,maxWidth:320}}><VolumeMeter level={level} label="Voice level" variant={variant} theme={theme}/>
   <label>Meter style <select value={variant} onChange={e=>setVariant(e.target.value)}><option value="needle">Needle</option><option value="bar">Bar</option><option value="segments">Segments</option><option value="tuner">Radio tuner</option><option value="speedometer">Speedometer</option></select></label>
   <label>Sample level <input type="range" min="0" max="1" step=".01" value={level} onChange={e=>setLevel(Number(e.target.value))}/></label>
   <label>Meter theme <select value={theme} onChange={e=>setTheme(e.target.value)}><option value="inherit">Follow catalog</option><option value="light">Light</option><option value="dark">Dark</option></select></label>
   <small>This example uses sample numbers, not your microphone.</small>
 </div>;
}
