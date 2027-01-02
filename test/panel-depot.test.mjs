import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {spawn} from "node:child_process";
import {fileURLToPath, pathToFileURL} from "node:url";
import {createRequire} from "node:module";

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const chrome = [process.env.CHROME_PATH, "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"].find(p => p && fs.existsSync(p));

const harness = `
import React from "react";
import {createRoot} from "react-dom/client";
import {flushSync} from "react-dom";
import {createPanelDepot, HostedPanel, Workspace, stack} from DIST_PATH;

const assert = (value, message) => { if (!value) throw new Error(message); };
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

(async () => {
  const out = document.getElementById("result");
  try {
    const shell = document.getElementById("shell");
    const tools = document.getElementById("tools");
    const canvas = document.getElementById("canvas");
    tools.addEventListener("click", () => { tools.dataset.clicked = "yes"; });
    const before = shell.innerHTML;
    const depot = createPanelDepot({tools, canvas});
    assert(document.getElementById("tools") === tools, "parked nodes stay in the document");
    assert(tools.parentNode.hasAttribute("data-panel-depot"), "nodes start in the parking container");
    assert(canvas.parentNode === tools.parentNode, "both nodes are parked together");

    const slot = document.createElement("div");
    shell.append(slot);
    assert(depot.show("tools", slot) === true, "show moves a node");
    assert(tools.parentNode === slot, "tools is in its slot");
    tools.click();
    assert(tools.dataset.clicked === "yes", "existing listeners still run");
    assert(depot.hide("tools", slot) === true, "hide parks the node");
    assert(tools.parentNode.hasAttribute("data-panel-depot"), "hidden node returns to parking");
    assert(depot.show("missing", slot) === false, "unknown names are ignored");

    const host = document.getElementById("root");
    const root = createRoot(host);
    function App({showCanvas}) {
      const panels = {
        tools: {title: "Tools", content: React.createElement(HostedPanel, {depot, name: "tools"})},
        canvas: {title: "Canvas", content: React.createElement(HostedPanel, {depot, name: "canvas"})},
      };
      return React.createElement(Workspace, {
        layout: showCanvas === "canvas" ? {...stack("main", ["tools", "canvas"]), active: "canvas"} : stack("main", showCanvas ? ["tools", "canvas"] : ["tools"]),
        onLayoutChange() {},
        panels,
      });
    }
    flushSync(() => root.render(React.createElement(App, {showCanvas: true})));
    await delay(20);
    assert(tools.closest("[data-hosted-panel=tools]"), "hosted tools node is placed in its panel");
    assert(!canvas.closest("[data-hosted-panel=canvas]"), "inactive tab does not keep its node mounted");
    flushSync(() => root.render(React.createElement(App, {showCanvas: "canvas"})));
    await delay(20);
    assert(canvas.closest("[data-hosted-panel=canvas]"), "activating a tab places its node");
    flushSync(() => root.render(React.createElement(App, {showCanvas: false})));
    await delay(20);
    assert(canvas.parentNode.hasAttribute("data-panel-depot"), "unmounted slot parks its node");
    flushSync(() => root.unmount());
    await delay(20);
    depot.restore();
    depot.restore();
    assert(tools.parentNode === shell && canvas.parentNode === shell && tools.nextElementSibling === canvas, "restore returns the original order");
    assert(!document.querySelector("[data-panel-depot]"), "parking container is removed");
    assert(depot.show("tools", slot) === false, "restored depot ignores later moves");
    out.textContent = "PASS";
  } catch (error) {
    out.textContent = "FAIL " + (error && error.stack || error);
  }
})();
`;

test("panel depot parks, places and restores existing nodes", {skip: chrome ? false : "Chrome is not installed", timeout: 60000}, async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "panel-depot-"));
  let proc;
  try {
    const entry = path.join(dir, "entry.js");
    fs.writeFileSync(entry, harness.replace("DIST_PATH", JSON.stringify(path.join(root, "dist/index.js"))));
    const webpack = require("webpack");
    await new Promise((resolve, reject) => {
      webpack({
        mode: "development",
        devtool: false,
        context: path.join(root, "test"),
        entry,
        output: {path: dir, filename: "bundle.js"},
        resolve: {modules: [path.join(root, "node_modules"), "node_modules"]},
      }, (err, stats) => {
        if (err || stats?.hasErrors()) reject(err ?? new Error(stats.toString({all: false, errors: true})));
        else resolve();
      });
    });
    const page = path.join(dir, "index.html");
    fs.writeFileSync(page, '<!doctype html><div id="shell"><section id="tools">Tools node</section><section id="canvas">Canvas node</section></div><div id="root"></div><pre id="result"></pre><script src="bundle.js"></script>');
    proc = spawn(chrome, ["--headless=new", "--no-sandbox", "--disable-gpu", "--disable-background-networking", "--remote-debugging-port=0", "--user-data-dir=" + path.join(dir, "profile"), pathToFileURL(page).href], {stdio: "ignore"});
    const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
    let port = 0;
    for (let n = 0; n < 200 && !port; n++) {
      const file = path.join(dir, "profile", "DevToolsActivePort");
      if (fs.existsSync(file)) port = Number(fs.readFileSync(file, "utf8").split("\n")[0]);
      if (!port) await delay(50);
    }
    assert.ok(port, "Chrome did not start");
    const pages = await (await fetch("http://127.0.0.1:" + port + "/json")).json();
    const target = pages.find(p => p.type === "page");
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
    let id = 0;
    const evaluate = () => new Promise((resolve, reject) => {
      const current = ++id;
      const listener = event => {
        const message = JSON.parse(String(event.data));
        if (message.id !== current) return;
        ws.removeEventListener("message", listener);
        if (message.error) reject(new Error(message.error.message));
        else resolve(message.result?.result?.value);
      };
      ws.addEventListener("message", listener);
      ws.send(JSON.stringify({id: current, method: "Runtime.evaluate", params: {expression: "document.getElementById('result')?.textContent ?? ''", returnByValue: true}}));
    });
    let result = "";
    for (let n = 0; n < 200 && !result; n++) {
      result = await evaluate();
      if (!result) await delay(50);
    }
    ws.close();
    assert.equal(result, "PASS", String(result).slice(0, 800));
  } finally {
    if (proc && proc.exitCode === null) {
      const exited = new Promise(resolve => proc.once("exit", resolve));
      proc.kill();
      await exited;
    }
    fs.rmSync(dir, {recursive: true, force: true});
  }
});
