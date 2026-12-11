import React, {useState} from "react";
import {Workspace, stack, lightTheme} from "dear-imreact";

const panels = {
  tools: {title:"Tools", content:"Use a lighter palette and change the divider width."},
  scene: {title:"Scene", content:"Move these panels just like the default workspace."}
};
const theme = {...lightTheme, accent:"#6b3ec5", dividerSize:"10px", headerHeight:"42px"};

export default function Example() {
  const [layout,setLayout] = useState({
    kind:"split", id:"light-split", axis:"vertical", ratio:.42,
    first:stack("tools-panel",["tools"]),
    second:stack("scene-panel",["scene"])
  });
  return React.createElement("div", {style:{height:250}},
    React.createElement(Workspace, {layout,onLayoutChange:setLayout,panels,theme}));
}
