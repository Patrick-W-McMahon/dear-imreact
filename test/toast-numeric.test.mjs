import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {ToastViewport} from "../dist/index.js";

const render=(progress, timeoutMs=3600)=>renderToStaticMarkup(
  React.createElement(ToastViewport,{items:[{id:"demo",title:"Demo",timeoutMs,progress}],onDismiss(){}}));

test("numeric toast countdown renders seconds without adding a progress bar",()=>{
  const html=render({style:"numeric"});
  assert.match(html,/data-countdown="true"/);
  assert.match(html,/class="di-toast-countdown" aria-hidden="true"><span>4<\/span>s/);
  assert.doesNotMatch(html,/di-toast-progress/);
});

test("persistent or segmented toasts do not render numeric seconds",()=>{
  assert.doesNotMatch(render({style:"numeric"},0),/di-toast-countdown|di-toast-progress/);
  const html=render({style:"segments",placement:"top"});
  assert.match(html,/data-style="segments"/);
  assert.doesNotMatch(html,/di-toast-countdown/);
});
