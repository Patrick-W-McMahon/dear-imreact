import { useState } from "react";
import { Workspace, stack } from "dear-imreact";

const start = {
  kind: "split", id: "position-lock-split", axis: "horizontal", ratio: 0.62,
  first: stack("editor", ["editor", "preview"]),
  second: stack("notes", ["notes"]),
};

export default function LockWorkspaceExample() {
  const [layout, setLayout] = useState(start);
  const [floating, setFloating] = useState([]);
  const [locked, setLocked] = useState(false);
  const panels = {
    editor: { title: "Editor", content: "Drag Preview next to Notes, resize the split, or float a tool before locking." },
    preview: { title: "Preview", content: "While locked, select tabs by clicking or with the arrow keys.", closable:true },
    notes: { title: "Notes", content: <label>Session notes <input defaultValue="Keep editing while locked" /></label> },
  };
  return <div className="demo-position-lock">
    <button type="button" aria-pressed={locked} onClick={() => setLocked(value => !value)}>
      Lock panel positions
    </button>{" "}
    <button type="button" disabled={locked} onClick={() => { setLayout(start); setFloating([]); }}>Reset layout</button>
    <p role="status">{locked ? "Locked: tab switching and editing still work." : "Unlocked: drag a tab, resize the split, or use Float."}</p>
    <div style={{height: 280}}>
      <Workspace layout={layout} onLayoutChange={setLayout} panels={panels} locked={locked}
        allowFloating floatingPanels={floating} onFloatingPanelsChange={setFloating} />
    </div>
  </div>;
}
