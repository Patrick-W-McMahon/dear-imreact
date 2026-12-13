import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {test} from "node:test";
import assert from "node:assert/strict";
import {SplitButton} from "../dist/index.js";

const props={label:"Export PNG",onAction(){},items:[{id:"svg",label:"SVG",onSelect(){}}]};
const render=(extra={})=>renderToStaticMarkup(React.createElement(SplitButton,{...props,...extra}));
const buttons=html=>[...html.matchAll(/<button\b[^>]*>/g)].map(x=>x[0]);
test("split action preserves two independently named native buttons and a closed menu",()=>{
 const html=render({menuLabel:"Export formats"});
 const [main,menu]=buttons(html);
 assert.equal(buttons(html).length,2);
 assert.match(main,/type="button"/);
 assert.doesNotMatch(main,/aria-haspopup/);
 assert.match(html,/>Export PNG<\/button>/);
 assert.match(menu,/aria-label="Export formats".*aria-haspopup="menu".*aria-expanded="false"/);
 assert.doesNotMatch(html,/role="menu"|aria-controls/);
});
test("empty or entirely unavailable menu does not disable the primary, and vice versa",()=>{
 const [main,menu]=buttons(render({items:[{...props.items[0],disabled:true}]}));
 assert.doesNotMatch(main,/disabled/);
 assert.match(menu,/disabled/);
 const [blockedAction,availableMenu]=buttons(render({actionDisabled:true}));
 assert.match(blockedAction,/disabled/);
 assert.doesNotMatch(availableMenu,/disabled/);
 assert.equal(buttons(render({disabled:true})).filter(b=>b.includes("disabled")).length,2);
});
