import { useState } from "react";
import { SchemaForm } from "dear-imreact";

const sections = [{
  id: "public-profile",
  label: "Public profile",
  fields: [
    { name: "displayName", type: "text", label: "Display name" },
    { name: "bio", type: "text", control: "textarea", label: "Bio" },
    { name: "showStatus", type: "checkbox", label: "Show online status" },
  ],
}];

export default function Example() {
  const [values, setValues] = useState({ displayName: "Morgan", bio: "I build games.", showStatus: true });
  const [saved, setSaved] = useState("");
  return (
    <form onSubmit={(event) => { event.preventDefault(); setSaved(JSON.stringify(values)); }}>
      <SchemaForm label="Profile fields" sections={sections} values={values} onChange={setValues} />
      <p><button type="submit">Save preview</button></p>
      <output aria-live="polite">{saved}</output>
    </form>
  );
}
