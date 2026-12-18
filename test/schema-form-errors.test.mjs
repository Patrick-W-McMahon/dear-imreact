import {test} from "node:test";
import assert from "node:assert/strict";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {SchemaForm} from "../dist/index.js";

const fields=[
  {name:"email",label:"Email",type:"text",description:"Use your work address."},
  {name:"team",label:"Team",type:"text",control:"combobox",options:[{value:"design",label:"Design"}]},
  {name:"tint",label:"Tint",type:"text",control:"color"},
  {name:"lock",label:"Lock",type:"checkbox",disabled:true},
];
const render=(extra)=>renderToStaticMarkup(createElement(SchemaForm,{
  label:"Account setup",sections:[{id:"profile",fields}],values:{email:"",team:"",tint:"#000000",lock:false},
  onChange(){},...extra,
}));
test("no validation UI or invalid state without host errors",()=>{
  const html=render();
  assert.doesNotMatch(html,/Correct \d+ error|aria-invalid|di-schema-error/);
});
test("error summary follows schema order and keeps a field's hint association",()=>{
  const html=render({errors:{team:"Choose a team.",email:"Enter an email address.",lock:"Request access.",unknown:"Ignore me."}});
  assert.match(html,/Correct 3 errors/);
  assert.ok(html.indexOf(">Email: Enter an email address.</a>")<html.indexOf(">Team: Choose a team.</a>"));
  assert.match(html,/<span>Lock: Request access\.<\/span>/);
  assert.doesNotMatch(html,/Ignore me/);
  assert.match(html,/<input[^>]*aria-describedby="[^"]+email-hint [^"]+email-error"[^>]*aria-invalid="true"/);
  assert.match(html,/<input[^>]*role="combobox"[^>]*aria-invalid="true"/);
});
test("inline-only mode retains invalid state and descriptions on composite controls",()=>{
  const html=render({showErrorSummary:false,errors:{tint:"Choose a tint.",email:"  "}});
  assert.doesNotMatch(html,/Correct \d+ error|email-error/);
  assert.match(html,/<button[^>]*class="di-color-trigger"[^>]*aria-describedby="[^"]+tint-error"[^>]*aria-invalid="true"/);
});
