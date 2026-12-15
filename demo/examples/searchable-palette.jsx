import React, {useRef,useState} from "react";
import {Modal,SearchablePalette} from "../../dist/index.js";

const commands = [
  {id:"navigation", label:"Navigation", items:[
    {id:"outline", label:"Go to Outline", keywords:["symbol","jump"]},
    {id:"recent", label:"Open Recent", keywords:["history"], description:"Show recently opened work"}
  ]},
  {id:"editing", label:"Editing", items:[
    {id:"format", label:"Format Draft", keywords:["indent","style"]},
    {id:"publish", label:"Publish Draft", disabled:true, description:"Unavailable in this preview"}
  ]}
];

const widgets = [
  {id:"data", label:"Data", items:[
    {id:"chart", label:"Line Chart", keywords:["trend","time series"], description:"Show a trend over time"},
    {id:"table", label:"Table", keywords:["grid","rows"]}
  ]},
  {id:"notes", label:"Notes", items:[
    {id:"note", label:"Text Card", keywords:["annotation","notes"]},
    {id:"picture", label:"Image Card", disabled:true, description:"Demo asset source unavailable"}
  ]}
];

function Example({groups, label, noun}) {
  const [result, setResult] = useState("Nothing selected yet.");
  return <>
    <SearchablePalette label={label} groups={groups}
      onActivate={id => {
        const item = groups.flatMap(group => group.items).find(item => item.id === id);
        setResult(noun + ": " + item.label);
      }}/>
    <p role="status">{result}</p>
  </>;
}
export default function CommandPaletteDemo() {
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState("Nothing selected yet.");
  const search = useRef(null);
  return <>
    <button type="button" onClick={() => setOpen(true)}>Open command palette</button>
    <p role="status">{result}</p>
    <Modal open={open} title="Command palette" onOpenChange={setOpen} initialFocusRef={search}>
      {open && <SearchablePalette label="Search commands" groups={commands} inputRef={search}
        onEscape={() => setOpen(false)}
        onActivate={id => {
          const item = commands.flatMap(group => group.items).find(item => item.id === id);
          setResult("Host received command: " + item.label);
          setOpen(false);
        }}/>}
    </Modal>
  </>;
}
export function WidgetPaletteDemo() {
  return <Example groups={widgets} label="Search widgets" noun="Host received widget"/>;
}
