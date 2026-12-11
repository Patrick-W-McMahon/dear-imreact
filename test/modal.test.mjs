import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {test} from "node:test";
import assert from "node:assert/strict";
import {Modal} from "../dist/index.js";

test("modal renders labeled native dialog, title, description and app-controlled footer", () => {
  const html=renderToStaticMarkup(createElement(Modal,{open:false,onOpenChange(){},
    title:"Save layout",description:"Changes are kept in this session.",size:"compact",
    footer:createElement("button",{type:"button"},"Save")},"Editor content"));
  assert.match(html,/<dialog[^>]+aria-labelledby=/);
  assert.match(html,/aria-describedby=/);
  assert.match(html,/data-size="compact"/);
  assert.match(html,/aria-label="Close dialog"/);
  assert.match(html,/>Save<\/button>/);
  assert.doesNotMatch(html,/<dialog\b[^>]*\sopen(?:=""|\s|>)/);
});
