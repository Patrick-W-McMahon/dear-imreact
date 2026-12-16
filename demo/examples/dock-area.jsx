import * as React from "react";
import {DockArea, column, createLayout, parseLayout, row, serializeLayout, tabs} from "../../dist/docking/index.js";
import dockCss from "../../src/docking/style.css?source";

function Counter() {
  const [count, setCount] = React.useState(0);
  return <button type="button" onClick={() => setCount(count + 1)}>Count: {count}</button>;
}

const initial = () => createLayout(row([tabs(["editor", "notes"]), column([tabs(["inspect"]), tabs(["output"])])]));
const panels = {
  editor: {title: "Editor", content: <Counter/>, closable: false},
  notes: {title: "Notes", content: <label>Panel notes <textarea defaultValue="Drag this tab, then come back."/></label>},
  inspect: {title: "Inspector", content: <p>Resize the split or move this tab.</p>},
  output: {title: "Output", content: <p>Save the layout, rearrange it, and restore.</p>},
};

export default function DockAreaDemo() {
  const [layout, setLayout] = React.useState(initial);
  const [saved, setSaved] = React.useState("");
  return <>
    <style>{dockCss}</style>
    <div style={{paddingBlockEnd: 8, display: "flex", gap: 8, flexWrap: "wrap"}}>
      <button type="button" onClick={() => setSaved(serializeLayout(layout))}>Save layout</button>
      <button type="button" disabled={!saved} onClick={() => setLayout(parseLayout(saved, {knownPanels: Object.keys(panels)}))}>Restore layout</button>
      <button type="button" onClick={() => setLayout(initial())}>Reset layout</button>
    </div>
    <div style={{height: 390}}>
      <DockArea aria-label="DockArea example" panels={panels} layout={layout} onLayoutChange={setLayout}/>
    </div>
  </>;
}
