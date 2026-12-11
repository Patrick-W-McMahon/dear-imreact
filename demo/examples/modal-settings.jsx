import { useState } from "react";
import { Modal, SchemaForm } from "dear-imreact";

const sections = [{
  id: "display",
  fields: [
    { type: "text", name: "project", label: "Project name" },
    { type: "checkbox", name: "grid", label: "Show grid" },
    { type: "text", name: "accent", label: "Accent", control: "color" },
  ],
}];

export default function Example() {
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState({ project: "Studio", grid: true, accent: "#2563eb" });
  return (
    <div>
      <button type="button" onClick={() => setOpen(true)}>Open display settings</button>
      <p>Project: {values.project}. Grid {values.grid ? "on" : "off"}.</p>
      <Modal title="Display settings" open={open} onOpenChange={setOpen} closeOnBackdrop
        footer={<button type="button" data-primary onClick={() => setOpen(false)}>Done</button>}>
        <SchemaForm label="Display fields" sections={sections} values={values} onChange={setValues} />
      </Modal>
    </div>
  );
}
