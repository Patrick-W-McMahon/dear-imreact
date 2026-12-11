import { useState } from "react";
import { TreeView } from "dear-imreact";
const nodes = [
  {
    id: "docs",
    label: "Documentation",
    children: [
      {
        id: "start",
        label: "Getting started",
      },
      {
        id: "api",
        label: "API reference",
        children: [
          {
            id: "layout",
            label: "Layout model",
          },
          {
            id: "themes",
            label: "Design tokens",
          },
        ],
      },
    ],
  },
  {
    id: "examples",
    label: "Examples",
    children: [
      {
        id: "editor",
        label: "Editor layout",
      },
    ],
  },
];
export default function Example() {
  const [item, choose] = useState(null);
  return (
    <>
      <TreeView
        nodes={nodes}
        label="Example library"
        defaultExpandedIds={["docs"]}
        showGuides
        onSelect={choose}
      />
      <p role="status">
        {item ? "Selected: " + item.label : "Select a node to see its name."}
      </p>
    </>
  );
}
