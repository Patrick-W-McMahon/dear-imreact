import { useState } from "react";
import { Workspace, stack } from "dear-imreact";

const start = {
  kind: "split", id: "floating-example-split", axis: "horizontal", ratio: 0.58,
  first: stack("main", ["canvas", "inspector"]),
  second: stack("side", ["notes"]),
};
const panels = {
  canvas: { title: "Canvas", content: "Float Inspector or Notes to keep it visible over the canvas." },
  inspector: { title: "Inspector", content: "Drag this window by its header. Drop it on either tab strip to dock, or click Dock to return it." },
  notes: { title: "Notes", content: "Float more than one panel and move each independently." },
};

export default function Example() {
  const [layout, setLayout] = useState(start);
  const [floating, setFloating] = useState([]);
  return (
    <>
      <button type="button" onClick={() => { setLayout(start); setFloating([]); }}>Reset layout</button>
      <div style={{ height: 340, marginTop: 10 }}>
        <Workspace layout={layout} onLayoutChange={setLayout} panels={panels}
          allowFloating floatingPanels={floating} onFloatingPanelsChange={setFloating} />
      </div>
    </>
  );
}
