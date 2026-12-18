import {test} from "node:test";
import assert from "node:assert/strict";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {AdaptiveSplitView} from "../dist/index.js";

test("Adaptive Split View renders both host panes and names controlled pane controls", () => {
  const html=renderToStaticMarkup(React.createElement(AdaptiveSplitView,{
    label:"Editing",primary:{label:"Outline",content:"existing outline"},
    secondary:{label:"Draft",content:React.createElement("textarea",{defaultValue:"unsaved draft"})},
    activePane:"secondary"
  }));
  assert.match(html,/aria-label="Editing"/);
  assert.match(html,/aria-controls="[^"]+-primary" aria-pressed="false">Outline/);
  assert.match(html,/aria-controls="[^"]+-secondary" aria-pressed="true">Draft/);
  assert.match(html,/existing outline/);
  assert.match(html,/unsaved draft/);
});
