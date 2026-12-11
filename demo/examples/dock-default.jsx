import { useState } from "react";
import { Workspace, stack } from "dear-imreact";
const start = () => ({
  kind: "split",
  id: "editor-layout",
  axis: "horizontal",
  ratio: 0.62,
  first: stack("main", ["editor", "preview"]),
  second: stack("side", ["inspector", "notes"]),
});
const panels = {
  editor: {
    title: "Editor",
    content: "A fixed tab. Drag Preview to either side of it to change the order.",
  },
  preview: {
    title: "Preview",
    closable: true,
    content:
      "Drag next to Editor to reorder, or click X to close. Reset restores this tab.",
  },
  inspector: {
    title: "Inspector",
    content: "Drag the separator to resize the workspace.",
  },
  notes: {
    title: "Notes",
    content: "Panels can hold any React content.",
  },
};
export default function Example() {
  const [layout, setLayout] = useState(start);
  return (
    <>
      <button type="button" onClick={() => setLayout(start())}>
        Reset layout
      </button>
      <div
        style={{
          height: 290,
          marginTop: 10,
        }}
      >
        <Workspace layout={layout} onLayoutChange={setLayout} panels={panels} />
      </div>
    </>
  );
}
