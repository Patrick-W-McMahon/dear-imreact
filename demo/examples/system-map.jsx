import {useState} from "react";
import {RelationshipGraph} from "dear-imreact";

const nodes = [
  {id:"root", label:"Example workspace", detail:"Synthetic system", level:0, tone:"accent"},
  {id:"capture", label:"Capture pipeline", detail:"Collect events", level:1},
  {id:"delivery", label:"Delivery pipeline", detail:"Publish results", level:1},
  {id:"worker", label:"Worker", detail:"Ready", level:2, tone:"positive"},
  {id:"review", label:"Review queue", detail:"Needs approval", level:2, tone:"warning"},
];
const edges = [
  {from:"root", to:"capture"}, {from:"root", to:"delivery"},
  {from:"capture", to:"worker"}, {from:"delivery", to:"review"},
];
const lightTokens = {
  "--di-viewport-bg":"#f8fbff", "--di-viewport-text":"#17263d", "--di-viewport-border":"#a6b5c8", "--di-viewport-dot":"#a6b5c8",
  "--panel-solid":"#fff", "--field":"#d9e8fc", "--line-strong":"#697e9a",
  "--ink":"#162a44", "--muted":"#304964", "--cyan":"#2166a4", "--accent":"#2166a4",
};

export default function SystemMapExample() {
  const [light,setLight] = useState(false);
  const [labels,setLabels] = useState(false);
  const [selected,setSelected] = useState();
  const [last,setLast] = useState("");
  const [viewport,setViewport] = useState({x:0,y:0,zoom:1});
  const name = nodes.find(node=>node.id===selected)?.label;
  return <div style={light ? lightTokens : undefined}>
    <p>
      <button type="button" aria-pressed={light} onClick={()=>setLight(!light)}>Light canvas</button>{" "}
      <button type="button" aria-pressed={labels} onClick={()=>setLabels(!labels)}>Alternate labels</button>
    </p>
    <RelationshipGraph label="Example system map" nodes={nodes} edges={edges}
      columns={labels ? ["Entry","Pipeline","Step"] : ["Workspace","Project","Task"]}
      selectedId={selected} onSelect={setSelected} onActivate={setLast}
      viewport={viewport} onViewportChange={setViewport} />
    <p>Selected: <output data-map-selection>{name || "None"}</output>{" "}
      <span data-map-last>{last ? "Activated: "+last : "No activation"}</span></p>
    <p data-map-viewport>Pan {Math.round(viewport.x)}, {Math.round(viewport.y)} · Zoom {Math.round(viewport.zoom*100)}%</p>
  </div>;
}
