import { useState } from "react";
import { SchemaForm, TreeView } from "dear-imreact";

const initial = {
  camera: { name: "Main camera", kind: "Camera", enabled: true, fieldOfView: 52 },
  key: { name: "Key light", kind: "Light", enabled: true, intensity: 75 },
  fill: { name: "Fill light", kind: "Light", enabled: true, intensity: 35 },
};
const objectFields = [
  { name: "name", type: "text", label: "Name" },
  { name: "enabled", type: "checkbox", label: "Enabled" },
];
const optics = { name: "fieldOfView", type: "number", control: "slider", label: "Field of view (°)", min: 20, max: 120 };
const light = { name: "intensity", type: "number", control: "slider", label: "Intensity (%)", min: 0, max: 100 };

export default function Example() {
  const [selected, setSelected] = useState("camera");
  const [objects, setObjects] = useState(initial);
  const object = objects[selected];
  const node = id => ({ id, label: objects[id].name.trim() || "Untitled " + objects[id].kind.toLowerCase() });
  const nodes = [node("camera"), { id: "lighting", label: "Lighting", children: [node("key"), node("fill")] }];
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem", alignItems: "start" }}>
      <section aria-label="Scene objects" style={{ flex: "1 1 12rem", minWidth: 0, overflowWrap: "anywhere" }}>
        <h4>Scene objects</h4>
        <TreeView nodes={nodes} label="Scene objects" showGuides defaultExpandedIds={["lighting"]}
          selectedId={selected} onSelect={item => setSelected(item.id)} />
      </section>
      <section aria-label="Property inspector" style={{ flex: "2 1 17rem", minWidth: 0 }}>
        <h4>Property inspector</h4>
        {object ? <SchemaForm key={selected} label={object.kind + " properties"}
          sections={[
            { id: "object", label: object.kind, fields: objectFields },
            { id: "settings", label: "Settings", fields: [object.kind === "Camera" ? optics : light] },
          ]}
          values={object} onChange={values => setObjects(previous => ({ ...previous, [selected]: values }))} />
          : <p>Choose a light or camera to edit its properties.</p>}
      </section>
    </div>
  );
}
