import {useState} from "react";
import {MarkdownViewer} from "dear-imreact";

const intro=[
  "# Render checklist",
  "",
  "Review the **lead narration** before exporting. Open the [component catalog](https://patrick-w-mcmahon.github.io/dear-imreact/) for help.",
  "",
  "1. Check timing against the animatic.",
  "2. Copy the example command.",
  "",
  "```sh",
  "node review-notes.mjs --draft",
  "```",
  "",
  "Literal HTML stays text: <strong>not a real tag</strong>.",
].join("\n");

export default function MarkdownViewerDemo(){
  const [source,setSource]=useState(intro);
  return <div>
    <label>Markdown source <textarea rows={8} value={source} onChange={event=>setSource(event.target.value)}
      style={{display:"block",width:"100%",boxSizing:"border-box"}}/></label>
    <MarkdownViewer label="Markdown preview" source={source}/>
  </div>;
}
