import { useEffect, useRef, useState } from "react";
import { Workspace, stack } from "dear-imreact";

const split = (id, axis, ratio, first, second) => ({ kind: "split", id, axis, ratio, first, second });
function makeLayout(compact) {
  const library = stack("library", ["assets", "layers"]);
  const stage = stack("stage", ["canvas", "preview"]);
  const inspector = stack("inspector", ["properties", "style"]);
  const bottom = stack("bottom", ["console", "notes"]);
  return compact
    ? split("page", "vertical", .76, split("compact-body", "vertical", .54, stage,
      split("compact-tools", "horizontal", .46, library, inspector)), bottom)
    : split("page", "vertical", .74, split("wide-body", "horizontal", .20, library,
      split("wide-main", "horizontal", .72, stage, inspector)), bottom);
}

const palette = [["Blue", "#68aefe"], ["Green", "#70d6b0"], ["Rose", "#f799aa"]];
const shapeNames = ["Circle", "Square", "Diamond"];

export default function ComplexWorkspaceExample() {
  const frame = useRef(null);
  const [compact, setCompact] = useState(false);
  const [layoutMode, setLayoutMode] = useState("auto");
  const [layouts, setLayouts] = useState(() => ({ wide: makeLayout(false), compact: makeLayout(true) }));
  const [floats, setFloats] = useState({ wide: [], compact: [] });
  const [shape, setShape] = useState("Circle");
  const [color, setColor] = useState(palette[0][1]);
  const [size, setSize] = useState(48);
  const [visible, setVisible] = useState(true);
  const [note, setNote] = useState("");
  const [events, setEvents] = useState(["Workspace ready"]);
  useEffect(() => {
    const host = frame.current;
    if (!host) return;
    const observer = new ResizeObserver(([entry]) => setCompact(entry.contentRect.width < 590));
    observer.observe(host);
    return () => observer.disconnect();
  }, []);
  const profile = layoutMode === "auto" ? compact ? "compact" : "wide" : layoutMode;
  const log = message => setEvents(list => [message, ...list].slice(0, 6));
  const artwork = <div role="img" aria-label={visible ? shape + " artwork" : "Artwork hidden"}
    style={{ minHeight: 75, height: "100%", display: "grid", placeItems: "center" }}>
    {visible && <span style={{ inlineSize: size, blockSize: size, maxInlineSize: "60%",
      background: color, borderRadius: shape === "Circle" ? "50%" : 3,
      transform: shape === "Diamond" ? "rotate(45deg) scale(.75)" : undefined }} />}
  </div>;
  const panels = {
    assets: { title: "Assets", closable: false, content: <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
      {shapeNames.map(name => <button key={name} type="button" aria-pressed={shape === name} onClick={() => {
        setShape(name); log("Selected " + name.toLowerCase());
      }}>{name}</button>)}
    </div> },
    layers: { title: "Layers", content: <label><input type="checkbox" checked={visible}
      onChange={event => { setVisible(event.target.checked); log(event.target.checked ? "Artwork shown" : "Artwork hidden"); }} /> Show artwork</label> },
    canvas: { title: "Canvas", closable: false, content: artwork },
    preview: { title: "Preview", content: artwork },
    properties: { title: "Inspect", closable: false, content: <label>Size{" "}
      <input type="range" min="24" max="100" value={size} onChange={event => setSize(Number(event.target.value))}
        style={{ width: "100%" }} />
      <output>{size} px</output>
    </label> },
    style: { title: "Style", content: <label>Fill{" "}
      <select value={color} onChange={event => { setColor(event.target.value); log("Updated fill"); }}>
        {palette.map(([name, value]) => <option key={value} value={value}>{name}</option>)}
      </select>
    </label> },
    console: { title: "Events", closable: false, content: <ol aria-label="Workspace events" style={{ margin: 0, paddingInlineStart: 20 }}>
      {events.map((message, index) => <li key={index}>{message}</li>)}
    </ol> },
    notes: { title: "Notes", content: <label>Project note{" "}
      <input value={note} onChange={event => setNote(event.target.value)} style={{ boxSizing: "border-box", maxWidth: "100%" }} />
    </label> },
  };
  return <div className="demo-complex-dock">
    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, marginBlockEnd: 8 }}>
      <label>Arrangement{" "}
        <select value={layoutMode} onChange={event => setLayoutMode(event.target.value)}>
          <option value="auto">Automatic</option><option value="wide">Wide</option><option value="compact">Stacked</option>
        </select>
      </label>
      <button type="button" onClick={() => {
        setLayouts(current => ({ ...current, [profile]: makeLayout(profile === "compact") }));
        setFloats(current => ({ ...current, [profile]: [] }));
      }}>Reset arrangement</button>
    </div>
    <div ref={frame} data-arrangement={profile} style={{ height: profile === "compact" ? 490 : 365 }}>
      <Workspace key={profile} layout={layouts[profile]}
        onLayoutChange={next => setLayouts(current => ({ ...current, [profile]: next }))}
        panels={panels} closableTabs allowFloating floatOnDrop
        floatingPanels={floats[profile]} onFloatingPanelsChange={next => setFloats(current => ({ ...current, [profile]: next }))}
        theme={{ tabPadding: "4px 7px", contentPadding: "8px", headerHeight: "31px", fontSize: "13px", dividerSize: "6px" }} />
    </div>
  </div>;
}
