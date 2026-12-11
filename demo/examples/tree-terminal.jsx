import { TreeView } from "dear-imreact";
const nodes = [
  {
    id: "source",
    label: "Source",
    children: [
      {
        id: "ui",
        label: "UI",
      },
      {
        id: "test",
        label: "Tests",
      },
    ],
  },
  {
    id: "archive",
    label: "Archive",
    children: [
      {
        id: "legacy",
        label: "Old examples",
        disabled: true,
      },
    ],
  },
];
const theme = {
  background: "#0d201b",
  text: "#ddfdec",
  hover: "#193a2e",
  selected: "#22533d",
  selectedText: "#e4ffef",
  focus: "#82f9b4",
  guide: "#376e54",
  icon: "#a4ffbe",
  fontFamily: "monospace",
  indent: "23px",
  rowHeight: "27px",
  radius: "2px",
};
export default function Example() {
  return (
    <TreeView
      nodes={nodes}
      label="Terminal folder tree"
      theme={theme}
      showGuides
      defaultExpandedIds={["source"]}
      renderIcon={(node) => (node.children ? "▣" : "◦")}
      renderToggle={(open) => (open ? "−" : "+")}
    />
  );
}
