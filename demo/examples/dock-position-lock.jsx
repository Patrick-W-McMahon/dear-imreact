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
  const [notes, setNotes] = useState("Keep editing while locked");
  const panels = {
    editor: { title: "Editor", content: "Drop a tab into the open middle to float it. Drag its title bar onto a tab strip to dock it again." },
    preview: { title: "Preview", content: "While locked, select tabs by clicking or with the arrow keys.", closable:true },
    notes: { title: "Notes", content: <label>Session notes <input value={notes} onChange={event => setNotes(event.target.value)} /></label> },
  };
  return <div className="demo-position-lock">
    <button type="button" aria-pressed={locked} onClick={() => setLocked(value => !value)}>
      Lock panel positions
    </button>{" "}
    <button type="button" disabled={locked} onClick={() => { setLayout(start); setFloating([]); }}>Reset layout</button>
    <p role="status">{locked ? "Locked: tab switching and editing still work." : "Unlocked: drag a tab or the Notes header into the open middle. Keyboard: focus a tab and press Alt+Shift+F."}</p>
    <div style={{height: 280}}>
      <Workspace layout={layout} onLayoutChange={setLayout} panels={panels} locked={locked}
        allowFloating floatOnDrop floatingPanels={floating} onFloatingPanelsChange={setFloating} />
    </div>
  </div>;
}
