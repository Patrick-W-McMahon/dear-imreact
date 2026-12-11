import React from "react";
import {CollapsiblePanel} from "dear-imreact";

export default function Example(){
  return React.createElement(CollapsiblePanel,{title:"Display options",headingLevel:4},
    React.createElement("label",null,React.createElement("input",{type:"checkbox"})," Show grid"),
    " ",
    React.createElement("label",null,React.createElement("input",{type:"checkbox"})," Show guides")
  );
}
