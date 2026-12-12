import {useState} from "react";
import {GlassPanel} from "dear-imreact";

export default function GlassPanelDemo(){

  const [glow,setGlow]=useState(false);
  const [opaque,setOpaque]=useState(false);
  const [showDetails,setShowDetails]=useState(false);
  const [count,setCount]=useState(0);

  return <div>
    <p className="glass-demo-controls">

      <button type="button" aria-pressed={glow} onClick={()=>setGlow(!glow)}>Subtle glow</button>
      <button type="button" aria-pressed={opaque} onClick={()=>setOpaque(!opaque)}>Opaque surface</button>
    </p>
    <div className="glass-demo-scene">
      <GlassPanel heading="Field notes" headingLevel={3} description="A quiet place to review short project notes."
        tone="accent" glow={glow} translucent={!opaque}
        actions={<><button type="button" aria-expanded={showDetails} onClick={()=>setShowDetails(!showDetails)}>{showDetails?"Hide details":"Show details"}</button>
          <button type="button" onClick={()=>setCount(count+1)}>Mark reviewed</button></>}>
        {showDetails ? <p data-glass-details>Materials, references, and observations are ready to review.</p> : <p>No changes are made by opening a panel.</p>}
        <p role="status" data-glass-count>Reviewed: {count}</p>
      </GlassPanel>
    </div>
  </div>;
}
