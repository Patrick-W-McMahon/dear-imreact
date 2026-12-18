import { useState } from "react";
import { EditableList, SchemaForm } from "dear-imreact";

const sections = [
  {
    id: "light",
    label: "Studio light",
    fields: [
      { name: "name", type: "text", label: "Name" },
      { name: "intensity", type: "number", control: "slider", label: "Intensity", min: 0, max: 100 },

      { name: "channels", type: "number", label: "Channels", min: 1, max: 16 },
      { name: "shadows", type: "checkbox", label: "Cast shadows" },
    ],
  },
  {
    id: "advanced",
    label: "Advanced properties",
    disclosure: { defaultOpen: false },
    fields: [
      { name: "offset", type: "number", control: "scrub", label: "Offset", min: -30, max: 30,
        description: "Drag the number box left or right, or click to type." },
      { name: "rotation", type: "number", control: "dial", label: "Rotation", min: 0, max: 360,
        description: "Drag the dial or use the arrow keys." },
    ],
  },
  {
    id: "groups",
    label: "Organization",
    fields: [
      { name: "tags", type: "custom", label: "Tags", render: ({ values, setValue, disabled }) => (
        <EditableList
          label="Light tags"
          items={values.tags}
          getItemId={(item) => item.id}
          renderItem={(item) => item.name}
          onAdd={disabled ? undefined : () => setValue("tags", [
            ...values.tags, { id: crypto.randomUUID(), name: "New tag" },
          ])}
          onRemove={disabled ? undefined : (item) => setValue("tags", values.tags.filter((tag) => tag.id !== item.id))}
        />
      ) },
    ],
  },
];

export default function Example() {
  const [values, setValues] = useState({
    name: "",
    intensity: 65,
    offset: 8,
    rotation: 245,
    channels: 3,
    shadows: true,
    tags: [{ id: "key", name: "Key light" }],
  });
  const [validated,setValidated] = useState(false);
  const errors = validated ? {
    name: values.name.trim() ? undefined : "Enter a name for this light.",
    rotation: values.rotation <= 180 ? undefined : "Set a rotation of 180° or less for this rig.",
  } : undefined;
  return <form noValidate onSubmit={event=>{event.preventDefault();setValidated(true);}}>
    <p>Submit the settings to see missing or out-of-range fields, then use the summary to jump to them.</p>
    <SchemaForm label="Light settings" sections={sections} values={values} onChange={setValues} errors={errors} />
    <button type="submit">Validate settings</button>
  </form>;
}
