import React from "react";
import {AdaptiveSplitView} from "dear-imreact";

export default function AdaptiveSplitDemo() {
  const panel = {display:"grid",gap:".65rem",padding:"1rem",border:"1px solid #55657a",borderRadius:".6rem"};
  return <AdaptiveSplitView label="Planning board"
    primary={{label:"Tasks",content:<div style={panel}><strong>Tasks</strong><label><input type="checkbox"/> Review draft</label><label><input type="checkbox"/> Share feedback</label></div>}}
    secondary={{label:"Draft",content:<div style={panel}><strong>Draft notes</strong><label htmlFor="adaptive-split-notes">Try typing, then switch panes</label><textarea id="adaptive-split-notes" rows={4} placeholder="Unsaved text stays here." style={{minWidth:0,width:"100%",boxSizing:"border-box"}}/></div>}}/>;
}
