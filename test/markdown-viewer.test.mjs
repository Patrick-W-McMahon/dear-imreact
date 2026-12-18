import {test} from "node:test";
import assert from "node:assert/strict";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {MarkdownViewer} from "../dist/index.js";

const render=(source,extra={})=>renderToStaticMarkup(createElement(MarkdownViewer,{source,...extra}));

test("renders bounded Markdown semantics and copyable fenced code",()=>{
 const html=render("# Intro\n\nRead **this**, *please*, and `npm`.\n\n3. One\n4. Two\n\n```js\nalert(1)\n```");
 assert.match(html,/<h1>Intro<\/h1>/);
 assert.match(html,/<strong>this<\/strong>, <em>please<\/em>, and <code>npm<\/code>/);
 assert.match(html,/<ol start="3"><li>One<\/li><li>Two<\/li><\/ol>/);
 assert.match(html,/aria-label="Copy Code block"/);
});

test("raw HTML, images, and unsafe protocols never become active markup",()=>{
 const html=render("<img src=x onerror=alert(1)>\n\n![offsite](https://image.test/p.png) [js](JaVaScRiPt:alert%281%29) [data](data:text/html,evil) [host](//elsewhere.test) [backslash](/\\evil.test) [userinfo](https://x@y.test)");
 assert.doesNotMatch(html,/<img|<a\s|<script/i);
 assert.match(html,/&lt;img src=x/);
});

test("link overrides receive only allowed native destinations",()=>{
 const links=[];
 const html=render("[Local](../help) [Section](#readme) [Web](https://example.com/) [Email](mailto:help@example.com) [File](file:///tmp/a)",{
   renderers:{link:({href,children})=>{links.push(href); return createElement("a",{href},children);}},
 });
 assert.deepEqual(links,["../help","#readme","https://example.com/","mailto:help@example.com"]);
 assert.match(html,/href="\.\.\/help"/);
 assert.doesNotMatch(html,/href="file:/);
});

test("custom code renderers receive text without interpreting it; very long input is bounded",()=>{
 let request;
 const html=render("```txt\n<b> x </b>\n```",{renderers:{codeBlock:props=>{request=props;return createElement("code",null,props.code);}}});
 assert.deepEqual(request,{code:"<b> x </b>",language:"txt"});
 assert.match(html,/&lt;b&gt; x &lt;\/b&gt;/);
 assert.match(render("x".repeat(200001)),/Preview truncated\./);
});
