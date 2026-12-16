import { useState } from "react";
import { Ribbon } from "dear-imreact";

export default function Example() {
  const [bold, setBold] = useState(false);
  const [status, setStatus] = useState("Choose a ribbon command.");
  return (
    <>
      <Ribbon
        title="Document Editor"
        label="Document ribbon"
        defaultTab="home"
        tabs={[
          { id: "home", label: "Home", groups: [
            { id: "clipboard", label: "Clipboard", commands: [
              { id: "paste", label: "Paste", icon: "▣", onAction: () => setStatus("Content pasted.") },
              { id: "copy", label: "Copy", icon: "▧", onAction: () => setStatus("Selection copied.") },
            ] },
            { id: "format", label: "Formatting", commands: [
              { id: "bold", label: "Bold", icon: "B", pressed: bold, onAction: () => {
                setStatus(bold ? "Bold turned off." : "Bold turned on.");
                setBold(!bold);
              } },
            ] },
          ] },
          { id: "insert", label: "Insert", groups: [
            { id: "objects", label: "Objects", commands: [
              { id: "table", label: "Table", icon: "▦", onAction: () => setStatus("Table inserted.") },
              { id: "picture", label: "Picture", icon: "▨", onAction: () => setStatus("Picture inserted.") },
            ] },
          ] },
        ]}
      />
      <p role="status">{status}</p>
    </>
  );
}
