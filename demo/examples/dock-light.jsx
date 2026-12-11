import { useState } from "react";
import { Workspace, stack, lightTheme } from "dear-imreact";
const panels = {
  tools: {
    title: "Tools",
    closable: false,
    content: "A fixed tab for project tools.",
  },
  assets: {
    title: "Assets",
    content: "An example browser for reusable assets.",
  },
  layers: {
    title: "Layers",
    content: "An example list of scene layers.",
  },
  scene: {
    title: "Scene",
    content: "This tab inherits closableTabs from its workspace.",
  },
  inspector: {
    title: "Inspector",
    closable: false,
    content: "A fixed tab for editing properties.",
  },
  history: {
    title: "History",
    content: "An example history panel.",
  },
};
const theme = {
  ...lightTheme,
  accent: "#6b3ec5",
  dividerSize: "10px",
  headerHeight: "42px",
};
const initialLayout = () => ({
  kind: "split",
  id: "light-split",
  axis: "vertical",
  ratio: 0.42,
  first: stack("tools-panel", ["tools", "assets", "layers"]),
  second: stack("scene-panel", ["scene", "inspector", "history"]),
});
export default function Example() {
  const [layout, setLayout] = useState(initialLayout);
  return (
    <>
      <button type="button" onClick={() => setLayout(initialLayout())}>
        Reset light inspector
      </button>
      <div
        style={{
          height: 280,
          marginTop: 10,
        }}
      >
        <Workspace
          layout={layout}
          onLayoutChange={setLayout}
          panels={panels}
          theme={theme}
          closableTabs
        />
      </div>
    </>
  );
}
