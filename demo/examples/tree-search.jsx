import { useId, useMemo, useState } from "react";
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
            id: "tokens",
            label: "Design tokens",
          },
          {
            id: "schema",
            label: "Layout schema",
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
      {
        id: "theme",
        label: "Theme switcher",
      },
    ],
  },
];
function filterTree(nodes, query) {
  const expanded = [];
  let count = 0;
  function visit(list) {
    return list.flatMap((node) => {
      const direct = node.label.toLowerCase().includes(query);
      const children = visit(node.children ?? []);
      if (!direct && !children.length) return [];
      if (direct) count++;
      if (children.length) expanded.push(node.id);
      return [
        {
          ...node,
          children: children.length ? children : undefined,
        },
      ];
    });
  }
  return {
    nodes: visit(nodes),
    expanded,
    count,
  };
}
export default function Example() {
  const id = useId();
  const [text, setText] = useState("");
  const [normalExpansion, setNormalExpansion] = useState(["docs"]);
  const [searchExpansion, setSearchExpansion] = useState(null);
  const query = text.trim().toLowerCase();
  const results = useMemo(() => (query ? filterTree(nodes, query) : null), [query]);
  return (
    <div className="tree-search-example">
      <label htmlFor={id}>Filter tree</label>
      <input
        id={id}
        type="search"
        value={text}
        placeholder="Try layout or tokens"
        onChange={(e) => {
          setText(e.currentTarget.value);
          setSearchExpansion(null);
        }}
      />
      <p role="status">
        {results
          ? results.count
            ? results.count + (results.count === 1 ? " match" : " matches")
            : "No matching items."
          : "Type to show matching items and their parent folders."}
      </p>
      {(results?.nodes ?? nodes).length > 0 && (
        <TreeView
          nodes={results?.nodes ?? nodes}
          label="Searchable documentation tree"
          showGuides
          expandedIds={
            results ? searchExpansion ?? results.expanded : normalExpansion
          }
          onExpandedChange={results ? setSearchExpansion : setNormalExpansion}
        />
      )}
    </div>
  );
}
