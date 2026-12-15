import { useState } from "react";
import { Ribbon } from "dear-imreact";

const grid = "grid";
export default function ResponsiveRibbon() {
  const [status, setStatus] = useState("Ready to edit.");
  const [guides, setGuides] = useState(true);
  const [snap, setSnap] = useState(false);
  const [constrained, setConstrained] = useState(true);
  const report = label => () => setStatus(label);
  const command = (id, label, icon, size = "compact") =>
    ({ id, label, icon, size, onAction: report(label + " selected.") });
  return <>
    <button type="button" onClick={() => setConstrained(!constrained)} aria-pressed={constrained}>Constrain ribbon</button>
    <div style={{maxWidth:constrained ? 420 : "none"}}>
    <Ribbon label="Responsive ribbon" overflow="menu" menuSections={[
      { id:"file", label:"File", items:[
        { id:"new", label:"New project", onAction:report("New project selected.") },
        { id:"open", label:"Open project", onAction:report("Open project selected.") },
        { id:"sep", kind:"separator" },
        { id:"export", label:"Export PNG", onAction:report("Export PNG selected.") },
      ] },
    ]} tabs={[
      { id:"design", label:"Design", groups:[
        { id:"create", label:"Create", layout:grid, rows:3, commands:[
          command("select", "Select", "↖", "large"),
          command("brush", "Brush", "✎"), command("text", "Text", "T"), command("shape", "Shape", "◇"),
          command("photo", "Place image", "▧"), command("fill", "Fill", "◈"), command("crop", "Crop", "⌗"),
        ] },
        { id:"arrange", label:"Arrange", layout:grid, rows:2, commands:[
          command("align", "Align", "≡", "large"),
          command("front", "Bring forward", "↑"), command("back", "Send back", "↓"),
          command("group", "Group", "▣"), command("distribute", "Distribute", "⋮"),
        ] },
        { id:"history", label:"History", layout:grid, rows:3, commands:[
          command("undo", "Undo", "↶"), { ...command("redo", "Redo", "↷"), disabled:true },
        ] },
      ] },
      { id:"view", label:"View", groups:[
        { id:"zoom", label:"Zoom", layout:grid, rows:2, commands:[
          command("fit","Fit canvas","⛶","large"), command("in","Zoom in","+"), command("out","Zoom out","−"),
        ] },
        { id:"display", label:"Display", commands:[
          { id:"guides", label:"Guides", icon:"⌗", pressed:guides, onAction:() => {
            setGuides(!guides); setStatus(guides ? "Guides hidden." : "Guides shown.");
          } },
          { id:"snap", label:"Snap", icon:"⊹", pressed:snap, onAction:() => {
            setSnap(!snap); setStatus(snap ? "Snap off." : "Snap on.");
          } },
        ] },
      ] },
    ]}/>
    </div>
    <p role="status">{status}</p>
    <small>Shrink the demo to reveal More. Widen it to restore the original command groups.</small>
  </>;
}
