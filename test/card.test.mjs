import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {test} from "node:test";
import assert from "node:assert/strict";
import {Card,CardGrid,QuickActions} from "../dist/index.js";
const h=React.createElement;
test("card grid composes cards, media, and an independent action rail",()=>{
  const html=renderToStaticMarkup(h(CardGrid,null,h(QuickActions,{actions:[
    {id:"save",label:"Save resource",icon:"*",pressed:false,onAction(){}}
  ]},h(Card,{heading:"Guide",media:h("span",null,"Illustration")},"Preview"))));
  assert.match(html,/di-card-grid/);
  assert.match(html,/di-card-media/);
  assert.match(html,/aria-expanded="false"/);
  assert.match(html,/aria-label="Save resource"[^>]*aria-pressed="false"/);
  assert.match(html,/Preview/);
});
test("an empty action rail doesn't add controls or a wrapper",()=>{
  assert.equal(renderToStaticMarkup(h(QuickActions,{actions:[]},"Content")),"Content");
});

test("offers a translucent overlay without changing the default rail",()=>{
 const props={actions:[{id:"info",label:"Info",icon:"i",onAction(){}}]};
 assert.match(renderToStaticMarkup(h(QuickActions,props,"Card")),/data-presentation="adjacent"/);
 assert.match(renderToStaticMarkup(h(QuickActions,{...props,presentation:"overlay"},"Card")),/data-presentation="overlay"/);
});
