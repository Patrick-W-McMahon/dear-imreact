import { useState } from "react";
import { Workspace, stack } from "dear-imreact";

const start = {
  kind: "split", id: "header-actions-split", axis: "horizontal", ratio: 0.58,
  first: stack("main", ["canvas", "layers"]),
  second: stack("side", ["notes"]),
};

export default function Example() {
  const [layout, setLayout] = useState(start);
  const [floating, setFloating] = useState([]);
  const [locked, setLocked] = useState(false);
  const [zoom, setZoom] = useState(100);
  const [layers, setLayers] = useState(["Background", "Foreground"]);
  const panels = {
    canvas: {
      title: "Canvas",
      content: <div style={{ transform: "scale(" + zoom / 100 + ")", transformOrigin: "top left" }}>Canvas at {zoom}%</div>,
      headerActions: <>
        <button type="button" aria-label="Zoom out" disabled={zoom <= 50} onClick={() => setZoom(z => z - 25)}>−</button>
        <button type="button" aria-label="Zoom in" disabled={zoom >= 150} onClick={() => setZoom(z => z + 25)}>+</button>
      </>,
    },
    layers: {
      title: "Layers",
      content: <ul>{layers.map(layer => <li key={layer}>{layer}</li>)}</ul>,
      headerActions: <button type="button" onClick={() => setLayers(list => [...list, "Layer " + (list.length + 1)])}>Add layer</button>,
    },
    notes: { title: "Notes", content: "This panel has no header actions." },
  };
  return <>
    <button type="button" onClick={() => { setLayout(start); setFloating([]); }}>Reset layout</button>{" "}
    <label><input type="checkbox" checked={locked} onChange={e => setLocked(e.target.checked)} /> Lock layout</label>
    <div style={{ height: 340, marginTop: 10 }}>
      <Workspace layout={layout} onLayoutChange={setLayout} panels={panels} locked={locked}
        allowFloating floatingPanels={floating} onFloatingPanelsChange={setFloating} />
    </div>
  </>;
}
