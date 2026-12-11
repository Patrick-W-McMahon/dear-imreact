import { useState } from "react";
import { SchemaForm } from "dear-imreact";

const sections = [{
  id: "palette",
  label: "Palette",
  fields: [
    { type: "text", name: "name", label: "Palette name" },
    { type: "text", name: "accent", label: "Accent color", control: "color",
      formats: ["hsl", "hex"], defaultFormat: "hsl",
      presets: ["#2563eb", "#7c3aed", "#0d9488", "#ea580c"] },
  ],
}];

export default function Example() {
  const [values, setValues] = useState({ name: "Studio", accent: "hsl(221, 83%, 53%)" });
  return (
    <div>
      <SchemaForm label="Theme palette" sections={sections} values={values} onChange={setValues} />
      <p>Accent value: <code>{values.accent}</code></p>
    </div>
  );
}
