import { useState } from "react";
import { EditableList } from "dear-imreact";
const items = [
  {
    id: "draft",
    name: "Draft",
  },
  {
    id: "final",
    name: "Final",
  },
];
export default function Example() {
  const [open, setOpen] = useState(false);
  const [selectedId, setSelected] = useState("draft");
  return (
    <>
      <button type="button" onClick={() => setOpen((value) => !value)}>
        {open ? "Close from outside" : "Open from outside"}
      </button>
      <div
        style={{
          marginTop: 10,
        }}
      >
        <EditableList
          label="Saved versions"
          items={items}
          getItemId={(item) => item.id}
          renderItem={(item) => item.name}
          collapsible
          open={open}
          onOpenChange={setOpen}
          selectedId={selectedId}
          onSelectionChange={setSelected}
        />
      </div>
      <p role="status">{"Selected ID: " + (selectedId ?? "none")}</p>
    </>
  );
}
