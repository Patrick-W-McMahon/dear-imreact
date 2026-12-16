import {test} from "node:test";
import assert from "node:assert/strict";
import {createElement as h} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {FloatingItemPicker, ItemPicker, ItemPickerPreviewVideo} from "../dist/index.js";

test("active preview is dispatched for committed value only, independent of candidates",()=>{
 const calls=[],items=[{value:"a",label:"A"},{value:"b",label:"B"}];
 const html=renderToStaticMarkup(h(ItemPicker,{
   label:"Avatar",value:"b",sections:[{id:"demo",items}],onPick(){},
   renderSelectedPreview:(item,context)=>{calls.push([item.value,context.motionAllowed]);return h("em",null,"Active artwork");},
   contextActions:[{id:"browse",label:"Browse",disabled:true,onAction(){assert.fail("renderer must not invoke the action");}}],
 }));
 assert.deepEqual(calls,[["b",false]]);
 assert.match(html,/aria-label="Avatar selected preview"><em>Active artwork/);
 assert.match(html,/aria-label="Avatar actions"><button[^>]*disabled="">Browse/);
 assert.equal((html.match(/Active artwork/g)||[]).length,1);
});
test("muted preview video accepts only supplied media and uses a still with motion off",()=>{
 const props={src:"/clip.webm",poster:"/still.png",label:"Motion clip"};
 const quiet=renderToStaticMarkup(h(ItemPickerPreviewVideo,{...props,motionAllowed:false}));
 assert.match(quiet,/<img[^>]*src="\/still.png" alt="Motion clip"/);
 assert.doesNotMatch(quiet,/clip.webm|<video/);
 const active=renderToStaticMarkup(h(ItemPickerPreviewVideo,{...props,motionAllowed:true}));
 assert.match(active,/<video[^>]*src="\/clip.webm"[^>]*muted=""[^>]*autoplay=""/i);
 assert.doesNotMatch(renderToStaticMarkup(h(ItemPickerPreviewVideo,{src:"",label:"Missing",motionAllowed:true})),/src=|<video/);
});

test("loading states distinguish first load, refresh and empty results",()=>{
 const props={label:"Avatar",value:null,sections:[],onPick(){},searchable:true};
 const render=overrides=>renderToStaticMarkup(h(ItemPicker,{...props,...overrides}));
 assert.match(render({loading:true}),/data-state="loading" role="status">Loading items/);
 const refresh=render({loading:true,sections:[{id:"demo",items:[{value:"a",label:"Available item"}]}]});
 assert.match(refresh,/Refreshing items/);
 assert.match(refresh,/Available item/);
 assert.match(render({}),/data-state="empty"[^>]*>No items available/);
 assert.match(render({}),/placeholder="Search items"/);
});

test("a media frame without a playable source or poster shows the fallback",()=>{
 const html=renderToStaticMarkup(h(ItemPickerPreviewVideo,{src:"",poster:"",label:"Missing",motionAllowed:true}));
 assert.match(html,/data-state="preview">Missing: preview unavailable/);
 assert.doesNotMatch(html,/<video|<img|Loading preview/);
});


test("media layout gives the floating selection and every tile a large preview slot",()=>{
 const calls=[],note="Do not take space in the artwork layout";
 const items=[{value:"a",label:"Aurora",description:note},{value:"none",label:"None"}];
 const props={presentation:"media",label:"Background Animation",value:"a",sections:[{id:"items",items}],onPick(){},
  renderItemPreview(item,ctx){calls.push([item.value,ctx.motionAllowed]);return item.value==="none"?null:h("em",null,"Artwork "+item.label);}
 };
 const trigger=renderToStaticMarkup(h(FloatingItemPicker,props));
 const tiles=renderToStaticMarkup(h(ItemPicker,props));
 assert.deepEqual(calls,[["a",false],["a",false],["none",false]]);
 assert.match(trigger,/data-presentation="media"/);
 assert.match(trigger,/aria-label="Background Animation: Aurora"/);
 assert.match(trigger,/Artwork Aurora/);
 assert.match(tiles,/data-presentation="media"/);
 assert.match(tiles,/aria-pressed="true"/);
 assert.match(tiles,/<b>None<\/b>/);
 assert.doesNotMatch(trigger+tiles,new RegExp(note));
});
