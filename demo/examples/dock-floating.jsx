import { useState } from "react";
import { Workspace, stack } from "dear-imreact";

const start = {
  kind: "split", id: "floating-example-split", axis: "horizontal", ratio: 0.58,
  first: stack("main", ["canvas", "inspector"]),
  second: stack("side", ["notes"]),
};
const panels = {
  canvas: { title: "Canvas", content: "Drag Inspector or Notes from its tab into the middle of the workspace to float it." },
  inspector: { title: "Inspector", content: "Drag this window by its header. Drop it on a tab strip to join, or near an edge to create a split. Dock returns it to a group." },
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
          allowFloating floatOnDrop floatingPanels={floating} onFloatingPanelsChange={setFloating} />
      </div>
    </>
  );
}
