import React, {useState} from "react";
import {FilePicker} from "../../dist/index.js";

const root = {id:"root", name:"Projects"};
const archive = {id:"archive", name:"Archive"};
const files = {
  root: [{...archive, kind:"folder"}, {id:"budget", name:"Budget.csv", kind:"file"}, {id:"cover", name:"Cover.png", kind:"file"}, {id:"locked", name:"Locked.csv", kind:"file", disabled:true}],
  archive: [{id:"prior", name:"Prior budget.csv", kind:"file"}],
};
export default function FilePickerDemo() {
  const [mode, setMode] = useState(null);
  const [folderId, setFolder] = useState(root.id);
  const [result, setResult] = useState("No file chosen. This example does not access storage.");
  return <>
    <button type="button" onClick={() => setMode("open")}>Open a file</button>{" "}
    <button type="button" onClick={() => setMode("save")}>Save As</button>
    <p role="status">{result}</p>
    <FilePicker open={mode !== null} mode={mode ?? "open"}
      folder={folderId === root.id ? root : archive} ancestors={folderId === root.id ? [] : [root]}
      entries={files[folderId]} filters={[{id:"csv", label:"CSV spreadsheets", extensions:[".csv"]}]}
      validateName={name => name.endsWith(".csv") ? undefined : "Use a .csv filename for this example."}
      initialName="Report.csv" onNavigate={setFolder} onCancel={() => setMode(null)}
      onChoose={choice => {
        setResult(choice.mode === "open" ? "Selected " + choice.entry.name : "Requested save as " + choice.name);
        setMode(null);
      }}/>
  </>;
}
