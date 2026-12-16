import { useState } from "react";
import { MenuBar } from "dear-imreact";

export default function Example() {
  const [status, setStatus] = useState("No command selected.");
  const [grid, setGrid] = useState(true);
  return (
    <>
      <MenuBar
        title="Document Editor"
        label="Editor menu"
        sections={[
          { id: "file", label: "File", items: [
            { id: "new", label: "New document", shortcut: "Ctrl+N", onAction: () => setStatus("New document created.") },
            { id: "line", kind: "separator" },
            { id: "save", label: "Save", shortcut: "Ctrl+S", onAction: () => setStatus("Document saved.") },
          ] },
          { id: "edit", label: "Edit", items: [
            { id: "undo", label: "Undo", disabled: true, onAction: () => {} },
            { id: "copy", label: "Copy", onAction: () => setStatus("Selection copied.") },
          ] },
          { id: "view", label: "View", items: [
            { id: "grid", label: "Show grid", checked: grid, onAction: () => {
              setStatus(grid ? "Grid hidden." : "Grid shown.");
              setGrid(!grid);
            } },
          ] },
        ]}
      />
      <p role="status">{status}</p>
    </>
  );
}
