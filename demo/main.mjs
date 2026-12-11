import React from "react";
import {createRoot} from "react-dom/client";
import Dock from "./examples/dock-default.mjs";
import dockCode from "./examples/dock-default.mjs?source";
import LightDock from "./examples/dock-light.mjs";
import lightDockCode from "./examples/dock-light.mjs?source";
import RoundDock from "./examples/dock-rounded.mjs";
import roundDockCode from "./examples/dock-rounded.mjs?source";
import SquareDock from "./examples/dock-square.mjs";
import squareDockCode from "./examples/dock-square.mjs?source";
import SoftRoundDock from "./examples/dock-soft-round.mjs";
import softRoundCode from "./examples/dock-soft-round.mjs?source";
import LeftCutDock from "./examples/dock-cut-start.mjs";
import leftCutCode from "./examples/dock-cut-start.mjs?source";
import RightCutDock from "./examples/dock-cut-end.mjs";
import rightCutCode from "./examples/dock-cut-end.mjs?source";
import Tree from "./examples/tree-default.mjs";
import treeCode from "./examples/tree-default.mjs?source";
import SearchTree from "./examples/tree-search.mjs";
import searchCode from "./examples/tree-search.mjs?source";
import TerminalTree from "./examples/tree-terminal.mjs";
import terminalCode from "./examples/tree-terminal.mjs?source";
import EditableDemo from "./examples/editable-list.mjs";
import editableCode from "./examples/editable-list.mjs?source";
import TabbedList from "./examples/editable-list-tabbed.mjs";
import tabbedListCode from "./examples/editable-list-tabbed.mjs?source";
import CurvedList from "./examples/editable-list-curved.mjs";
import curvedListCode from "./examples/editable-list-curved.mjs?source";
import HeaderList from "./examples/editable-list-header.mjs";
import headerListCode from "./examples/editable-list-header.mjs?source";
import ControlledList from "./examples/editable-list-controlled.mjs";
import controlledListCode from "./examples/editable-list-controlled.mjs?source";
import EmptyList from "./examples/editable-list-empty.mjs";
import emptyListCode from "./examples/editable-list-empty.mjs?source";
import GridDemo from "./examples/data-grid.mjs";
import gridCode from "./examples/data-grid.mjs?source";
import BasicCardGrid from "./examples/card-basic.mjs";
import basicCardCode from "./examples/card-basic.mjs?source";
import CardsDemo from "./examples/card-actions.mjs";
import cardsCode from "./examples/card-actions.mjs?source";
import StandaloneActions from "./examples/standalone-actions.mjs";
import actionsCode from "./examples/standalone-actions.mjs?source";
import LeftActions from "./examples/left-actions.mjs";
import leftActionsCode from "./examples/left-actions.mjs?source";
import RowActions from "./examples/row-actions.mjs";
import rowActionsCode from "./examples/row-actions.mjs?source";
import PopOutActions from "./examples/popout-actions.mjs";
import popOutCode from "./examples/popout-actions.mjs?source";
import Panel from "./examples/panel-default.mjs";
import panelCode from "./examples/panel-default.mjs?source";
import LightPanel from "./examples/panel-light.mjs";
import lightPanelCode from "./examples/panel-light.mjs?source";

const h=React.createElement;
const widgets=[
 {id:"docking",name:"Docking Workspace",tag:"Layout",symbol:"▥",
  summary:"Arrange editor panels with tab groups, docking previews and resizable splits.",
  examples:[["Editor workspace","Drag a tab before or after another; Preview is closable, while Editor stays. Reset brings the original tabs back.",Dock,dockCode],["Light inspector","Reorder six tabs across two groups. Tools and Inspector stay open; the others can close. Reset brings them back.",LightDock,lightDockCode],["Rounded tabs","Rounded top corners, set with tabRadius: 10px.",RoundDock,roundDockCode],["Square tabs","The same workspace with square corners, set with tabRadius: 0px.",SquareDock,squareDockCode],["Soft-rounded tabs","A larger 16px radius softens the same top corners.",SoftRoundDock,softRoundCode],["Left-cut tabs","The leading edge is diagonal and the trailing edge stays square.",LeftCutDock,leftCutCode],["Right-cut tabs","The trailing edge is diagonal, with room for the close button.",RightCutDock,rightCutCode]]},
 {id:"tree-view",name:"Tree View",tag:"Navigation",symbol:"⌘",
  summary:"Explore nested content with mouse controls, arrow keys and type-ahead.",
  examples:[["Documentation tree","Expand API reference, then select a child to update the label.",Tree,treeCode],["Searchable tree","Filter by name. Matching branches open automatically, and clearing the search restores your prior expansion.",SearchTree,searchCode],["Terminal folders","Compact rows, a green palette, and alternate icons.",TerminalTree,terminalCode]]},
 {id:"editable-list",name:"Editable List",tag:"Data entry",symbol:"+",
  summary:"A small list with a selected item and separate add/remove actions.",
  examples:[["Project checklist","Select a task to enable Remove, or add a new task with +.",EditableDemo,editableCode],["Tabbed controls","The plus and minus buttons share a slim tray attached to the lower edge.",TabbedList,tabbedListCode],["Tabbed controls with a curved join","The same tray with soft shoulders where it meets the list. The center seam stays straight.",CurvedList,curvedListCode],["Collapsible list with buttons","Click the header to collapse. The labeled Add and Remove buttons stay independent.",HeaderList,headerListCode],["Collapsible list without action buttons","The header and the external control open the same list; the app shows the selected ID.",ControlledList,controlledListCode],["Add-only empty state","Try a custom empty message and an Add action without Remove.",EmptyList,emptyListCode]]},
 {id:"data-grid",name:"Data Grid",tag:"Data entry",symbol:"#",
  summary:"An accessible table with inline editors for selected columns.",
  examples:[["Studio inventory","Edit an asset name or quantity. Save commits the value; Cancel leaves it unchanged.",GridDemo,gridCode]]},
 {id:"card-grid",name:"Card Grid",tag:"Layout",symbol:"▦",summary:"Responsive cards with optional side actions.",examples:[["Plain card grid","A responsive grid of cards with no menus or actions.",BasicCardGrid,basicCardCode],["Card grid with quick actions","Hover over a card to reveal a translucent rail overlapping its right edge. On touch, use the actions button.",CardsDemo,cardsCode]]},
 {id:"quick-actions",name:"Quick Actions",tag:"Controls",symbol:"⋯",summary:"Attach a slim action rail to a card or any other content.",examples:[["Actions on plain content","Hover the blue panel to show a translucent strip over its right edge. This example does not use Card.",StandaloneActions,actionsCode],["Left-edge overlay","Pin the preview or refresh it with a translucent rail attached to its left side.",LeftActions,leftActionsCode],["Compact row actions","Toggle muting and compare the unavailable Archive action.",RowActions,rowActionsCode],["Pop-out actions","This alternative opens beside the panel instead of covering its edge.",PopOutActions,popOutCode]]},
 {id:"collapsible-panel",name:"Collapsible Panel",tag:"Disclosure",symbol:"▤",
  summary:"Show or hide a group of controls without resetting what’s inside.",
  examples:[["Display options","Change an option, close the group and reopen it.",Panel,panelCode],["Controlled light panel","Use either the header or the external button. Both update the same state.",LightPanel,lightPanelCode]]}
];
function getRoute(){
 const hash=window.location.hash.slice(1);
 return widgets.find(widget=>widget.id===hash)??widgets[0];
}
function Example({item,index}){
 const [title,description,Preview,source]=item;
 const [copied,setCopied]=React.useState("");
 async function copy(){
  try {await navigator.clipboard.writeText(source);setCopied("Copied");}
  catch {setCopied("Select the code to copy");}
 }
 return h("article",{className:"example","aria-labelledby":"example-"+index},
  h("div",{className:"example-head"},h("h2",{id:"example-"+index},title),h("p",null,description)),
  h("div",{className:"example-body"},
   h("section",{className:"preview","aria-label":title+" live preview"},h("div",{className:"example-label"},h("span",{className:"live-dot","aria-hidden":"true"}),"Live preview"),h("div",{className:"preview-content"},h(Preview))),
   h("section",{className:"code","aria-label":title+" source code"},
    h("div",{className:"code-header"},h("div",{className:"example-label"},"React example"),h("button",{type:"button",onClick:copy,"aria-label":"Copy code for "+title},copied||"Copy")),
    h("pre",{tabIndex:0},h("code",null,source))
   )));
}
function App(){
 const [widget,setWidget]=React.useState(getRoute);
 const [dark,setDark]=React.useState(()=>{
  try {return localStorage.getItem("dear-imreact-catalog-theme")==="dark";}
  catch {return false;}
 });
 React.useLayoutEffect(()=>{
  const theme=dark?"dark":"light";
  document.documentElement.dataset.catalogTheme=theme;
  try {localStorage.setItem("dear-imreact-catalog-theme",theme);} catch {}
 },[dark]);
 const heading=React.useRef(null);
 React.useEffect(()=>{
  function route(){
   setWidget(getRoute());
   window.scrollTo(0,0);
   requestAnimationFrame(()=>heading.current?.focus({preventScroll:true}));
  }
  window.addEventListener("hashchange",route);
  return ()=>window.removeEventListener("hashchange",route);
 },[]);
 return h(React.Fragment,null,
  h("a",{className:"skip",href:"#component-heading",onClick:e=>{e.preventDefault();heading.current?.focus();}},"Skip to component"),
  h("aside",{className:"catalog-sidebar"},
   h("div",{className:"brand"},h("span",{className:"brand-mark","aria-hidden":"true"},"DI"),h("div",null,h("strong",null,"Dear ImReact"),h("span",null,"Component catalog"))),
   h("button",{className:"theme-toggle",type:"button","aria-pressed":dark,onClick:()=>setDark(value=>!value)},
    h("span",null,"Dark theme"),h("span",{className:"theme-switch","aria-hidden":"true"})),
   h("nav",{"aria-label":"Widget demos"},h("p",{className:"sidebar-label"},"Widgets"),
    ...widgets.map(w=>h("a",{key:w.id,href:"#"+w.id,"aria-current":w.id===widget.id?"page":undefined},h("span",{"aria-hidden":"true"},w.symbol),w.name))),
   h("a",{className:"repo",href:"https://github.com/Patrick-W-McMahon/dear-imreact"},"← Back to GitHub repo")),
  h("main",{className:"catalog-main"},
   h("header",{className:"catalog-hero"},
    h("div",{className:"eyebrow"},"Component / "+widget.tag),
    h("h1",{id:"component-heading",tabIndex:-1,ref:heading},widget.name),
    h("p",null,widget.summary),
    h("div",{className:"example-guide"},"Imports shown for the open-source preview. Include the library stylesheet "," ",h("code",null,'import "dear-imreact/style.css";')," once in your app.")),
   h("div",{className:"examples",key:widget.id},...widget.examples.map((item,index)=>h(Example,{key:item[0],item,index})))));
}
createRoot(document.getElementById("app")).render(h(App));
