import {test} from "node:test";
import assert from "node:assert/strict";
import {createElement as h} from "react";
import {renderToStaticMarkup as render} from "react-dom/server";
import {ItemPicker,FloatingItemPicker,ItemPickerTriggerPreview} from "../dist/index.js";

const one={value:"a",label:"Alpha",preview:h("b",null,"Original alpha")};
const two={value:"b",label:"Beta",preview:h("b",null,"Original beta"),disabled:true};
const sections=[{id:"demo",items:[one,two]}];
const base={sections,value:"a",label:"Widget",onPick(){assert.fail("rendering must not select an item");}};
const renderer=calls=>(item,context)=>{
 calls?.push({value:item.value,surface:context.surface,motionAllowed:context.motionAllowed});
 return h("i",{"data-surface":context.surface,"data-item":item.value,"data-motion":String(context.motionAllowed)},item.label);
};
const count=(html,text)=>html.split(text).length-1;

test("one renderer supplies the trigger, tiles and committed preview",()=>{
 const calls=[];
 const props={...base,layout:"split",renderItem:renderer(calls)};
 const closed=render(h(FloatingItemPicker,{...props,triggerAppearance:"square"}));
 assert.match(closed,/data-appearance="square"/);
 assert.match(closed,/aria-label="Widget: Alpha"/);
 assert.match(closed,/data-surface="trigger" data-item="a" data-motion="false"/);
 assert.doesNotMatch(closed,/data-surface="tile"/);
 assert.doesNotMatch(closed,/di-floating-picker-copy/);

 const opened=render(h(ItemPicker,props));
 assert.equal(count(opened,'data-surface="tile"'),2);
 assert.equal(count(opened,'data-surface="preview"'),1);
 assert.match(opened,/data-surface="preview" data-item="a"/);
 assert.doesNotMatch(opened,/data-surface="preview" data-item="b"/);
 assert.ok(calls.every(call=>call.motionAllowed===false));
 assert.match(render(h(ItemPickerTriggerPreview,{item:two,renderItem:renderer()})),/aria-hidden="true"><i data-surface="trigger" data-item="b"/);
});

test("stacked floating picker shows the shared selected preview exactly once",()=>{
 const html=render(h(FloatingItemPicker,{...base,renderItem:renderer()}));
 assert.equal(count(html,'data-surface="preview"'),1);
 assert.match(html,/di-floating-picker-copy/);
 assert.doesNotMatch(html,/data-appearance="square"/);
});

test("surface-specific renderers override the shared renderer",()=>{
 const split=render(h(FloatingItemPicker,{...base,layout:"split",renderItem:renderer(),
  renderTriggerPreview:()=>h("u",null,"Custom trigger"),
  renderSelectedPreview:()=>h("u",null,"Custom preview")}));
 assert.match(split,/Custom trigger/);
 assert.doesNotMatch(split,/data-surface="trigger"/);
 const inline=render(h(ItemPicker,{...base,renderItem:renderer(),
  renderItemPreview:()=>h("u",null,"Custom tile"),
  renderSelectedPreview:()=>h("u",null,"Custom preview")}));
 assert.equal(count(inline,"Custom tile"),2);
 assert.equal(count(inline,"Custom preview"),1);
 assert.doesNotMatch(inline,/data-surface=/);
});

test("missing artwork falls back without losing the trigger text",()=>{
 const none=()=>null;
 const fallback=render(h(ItemPicker,{...base,layout:"split",renderItem:none}));
 assert.equal(count(fallback,"Original alpha"),1);
 assert.equal(count(fallback,"No preview available."),1);
 const trigger=render(h(FloatingItemPicker,{...base,triggerAppearance:"square",renderItem:none}));
 assert.match(trigger,/Original alpha/);
 assert.match(trigger,/data-appearance="square"/);
 const missing=render(h(FloatingItemPicker,{...base,value:"missing",triggerAppearance:"square",renderItem:none}));
 assert.doesNotMatch(missing,/data-appearance="square"/);
 assert.match(missing,/di-floating-picker-copy/);
 assert.match(missing,/aria-label="Widget: Choose an item"/);
 assert.equal(render(h(ItemPickerTriggerPreview,{})),'<span class="di-item-picker-trigger-visual" aria-hidden="true"></span>');
});

test("existing artwork and default floating appearance remain unchanged",()=>{
 const inline=render(h(ItemPicker,base));
 assert.match(inline,/Original alpha/);
 assert.match(inline,/Original beta/);
 assert.doesNotMatch(inline,/di-item-picker-selected-preview/);
 const floating=render(h(FloatingItemPicker,{...base,renderTriggerPreview:()=>h("u",null,"Legacy trigger")}));
 assert.match(floating,/Legacy trigger/);
 assert.doesNotMatch(floating,/di-item-picker-trigger-visual/);
 assert.match(floating,/di-floating-picker-copy/);
});
