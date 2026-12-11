import { useState } from "react";
import { SchemaForm } from "dear-imreact";

const sections = [{
  id: "delivery",
  label: "Delivery",
  fields: [
    { type: "text", control: "combobox", name: "destination", label: "Destination",
      placeholder: "Find a city", options: [
        { value: "boston", label: "Boston" },
        { value: "boulder", label: "Boulder" },
        { value: "montreal", label: "Montreal" },
        { value: "newhaven", label: "New Haven" },
      ] },
    { type: "checkbox", name: "notify", label: "Notify me" },
  ],
}];

export default function Example() {
  const [values, setValues] = useState({ destination: "boston", notify: false });
  return (
    <div>
      <SchemaForm label="Delivery settings" sections={sections} values={values} onChange={setValues} />
      <p>Destination value: <code>{values.destination}</code></p>
    </div>
  );
}
