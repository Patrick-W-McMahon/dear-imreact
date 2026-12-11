import React, {useState} from "react";
import {CollapsiblePanel,lightPanelTheme} from "dear-imreact";

export default function Example(){
  const [open,setOpen]=useState(false);
  return React.createElement(React.Fragment,null,
    React.createElement("button",{type:"button",onClick:()=>setOpen(!open)},open?"Close externally":"Open externally"),
    React.createElement("div",{style:{marginTop:10}},
      React.createElement(CollapsiblePanel,{
        title:"Preview settings",headingLevel:4,open,onOpenChange:setOpen,
        theme:{...lightPanelTheme,radius:"4px",maxBodyHeight:"110px"},
        renderIndicator:expanded=>expanded?"−":"+"
      },React.createElement("label",null,React.createElement("input",{type:"checkbox"})," Show preview labels"))
    )
  );
}
