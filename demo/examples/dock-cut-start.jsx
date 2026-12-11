import { useState } from "react";
import { Workspace, stack, lightTheme } from "dear-imreact";
const tabs = ["outline", "notes", "history"];
const panels = {
  outline: {
    title: "Outline",
    content: "A fixed tab for navigating the project.",
  },
  notes: {
    title: "Notes",
    closable: true,
    content: "A closable notes tab.",
  },
  history: {
    title: "History",
    content: "A fixed tab for recent changes.",
  },
};
const theme = {
  ...lightTheme,
  tabRadius: "0px",
};
export default function Example() {
  const start = () => stack("review", tabs);
  const [layout, setLayout] = useState(start);
  return (
    <>
      <button type="button" onClick={() => setLayout(start())}>
        Reset tabs
      </button>
      <div
        style={{
          height: 140,
          marginTop: 10,
        }}
      >
        <Workspace
          layout={layout}
          onLayoutChange={setLayout}
          panels={panels}
          theme={theme}
          tabShape="cut-start"
        />
      </div>
    </>
  );
}
