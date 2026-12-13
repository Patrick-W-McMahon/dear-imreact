import React, {useState} from "react";
import {MediaGallery} from "dear-imreact";
import motionSample from "../media/motion-sample.webm";

const scenes = [
  ["Dawn ridge", "#334974", "#efad82", "#303557"],
  ["Juniper lake", "#355e54", "#78bdab", "#263e56"],
  ["Copper canyon", "#9f4831", "#ffd38a", "#7d3130"],
  ["Snow line", "#5a6da5", "#e0effb", "#414975"],
  ["Blue inlet", "#1c4f73", "#8ed6e1", "#293c72"],
  ["Lavender dusk", "#544078", "#e6b1d4", "#302557"],
  ["Moss valley", "#445e37", "#cfde97", "#324944"],
  ["Silver dunes", "#536075", "#cce2ec", "#435467"],
  ["Cedar hills", "#395346", "#c3cb99", "#293c47"],
  ["Rose horizon", "#783f69", "#eeb7aa", "#4d3159"],
  ["Frost harbor", "#385b74", "#b0d6e8", "#30385f"],
  ["Gold plateau", "#886348", "#ffce77", "#5d3a45"],
  ["Indigo plain", "#3e4777", "#9aaaf1", "#292352"],
  ["Twilight coast", "#34416b", "#ffbdb0", "#3a3353"],
];
const makeLandscape = ([label, sky, sun, ground], index, prefix = "scene") => ({
  id: prefix + "-" + index, label, alt: label + ", a stylized landscape with layered ridges and a round sun",
  src: "data:image/svg+xml," + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">' +
    '<path fill="' + sky + '" d="M0 0h640v360H0z"/><circle fill="' + sun +
    '" cx="' + (146 + (index % 8) * 49) + '" cy="121" r="55"/><path fill="' + sun +
    '" opacity=".37" d="M0 220 130 144 237 207 337 132 505 224 640 158v202H0z"/>' +
    '<path fill="' + ground + '" d="M0 273 110 205 204 254 383 185 502 261 640 203v157H0z"/>' +
    '<path fill="#111827" opacity=".4" d="M0 322 161 273 344 313 493 254 640 297v63H0z"/></svg>'),
});
const landscapes = scenes.map((scene,index)=>makeLandscape(scene,index));
const fieldPlates = [
  ["Morning headland", "#244655", "#c4e7dd", "#233448"],
  ["High meadow", "#3d6664", "#ffe3aa", "#2b4753"],
  ["Salt marsh", "#355975", "#b8eddd", "#263b59"],
  ["Apricot valley", "#a45146", "#ffe0ae", "#69434f"],
  ["Clouded summit", "#535272", "#ffe4e6", "#2d3454"],
  ["Reed shore", "#3b675d", "#dcebb1", "#29444c"],
  ["Starfall basin", "#343365", "#e6ccfb", "#252c53"],
].map((scene,index)=>makeLandscape(scene,index+2,"field-plate"));

const items = [landscapes[0], {
  id: "motion", kind: "video", label: "Motion study", src: motionSample,
  poster: "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 90"><path fill="#292948" d="M0 0h160v90H0z"/><circle fill="#f39360" cx="80" cy="45" r="27"/><path fill="#fff" d="m74 32 22 13-22 13z"/></svg>'),
}, ...landscapes.slice(1,7)];
const storefrontItems = [...items,...landscapes.slice(7)];
const landscapeItems = [...items,...fieldPlates];

export default function MediaGalleryDemo() {
  const [selectedId, setSelectedId] = useState(landscapeItems[0].id);
  const selectedIndex=Math.max(0,landscapeItems.findIndex(item=>item.id===selectedId));
  const selected=landscapeItems[selectedIndex], motion=selected.kind==="video";
  return <div className="demo-media-landscape">
    <MediaGallery label="Landscape previews" presentation="storefront" items={landscapeItems}
      selectedId={selectedId} onSelectionChange={setSelectedId}/>
    <aside className="demo-landscape-inspector" aria-label="Landscape scene inspector">
      <p className="demo-landscape-kicker">Landscape field notes</p>
      <h3>{selected.label}</h3>
      <p className="demo-landscape-description">{motion?"Short motion study. Use the player controls to start playback.":selected.alt}</p>
      <dl>
        <dt>{motion?"Clip":"Plate"}</dt><dd>{String(selectedIndex+1).padStart(2,"0")} of {landscapeItems.length}</dd>
        <dt>Medium</dt><dd>{motion?"Video":"Digital illustration"}</dd>
      </dl>
    </aside>
  </div>;
}

export function StorefrontMediaGalleryDemo() {
  const [selectedId,setSelectedId]=useState(items[0].id);
  return <div className="demo-media-storefront">
    <MediaGallery label="Landscape Collection media" presentation="storefront" items={storefrontItems}
      selectedId={selectedId} onSelectionChange={setSelectedId}/>
    <aside className="demo-media-storefront-summary" aria-label="Example package details">
      <strong>Landscape Collection</strong>
      <p>A sample package of illustrated landscapes and a short motion study.</p>
      <dl><dt>Type</dt><dd>Media assets</dd><dt>Version</dt><dd>1.0</dd></dl>
    </aside>
  </div>;
}
