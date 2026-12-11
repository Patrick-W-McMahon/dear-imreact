import React from "react";
import {CollapsiblePanel} from "dear-imreact";

export default function Example(){
  return React.createElement(CollapsiblePanel,{title:"Document types",headingLevel:4},
    React.createElement("label",null,React.createElement("input",{type:"checkbox"})," Guide"),
    " ",
    React.createElement("label",null,React.createElement("input",{type:"checkbox"})," Checklist")
  );
}
