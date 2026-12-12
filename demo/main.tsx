import * as React from "react";
import { createRoot } from "react-dom/client";
import {
  DockArea,
  column,
  createLayout,
  getPanelIds,
  row,
  tabs,
  usePanel,
  usePersistentLayout,
  type DockLayout,
  type PanelRegistry,
} from "dearimreact";
import "../src/styles.css";
import "./demo.css";

const STORAGE_KEY = "dearimreact-demo-layout";

const defaultLayout = (): DockLayout =>
  createLayout(
    row(
      [
        column([tabs(["welcome", "widgets"]), tabs(["hierarchy"])], [0.55, 0.45]),
        column([tabs(["scene", "counter"]), tabs(["log", "layout"])], [0.65, 0.35]),
        tabs(["inspector"]),
      ],
      [0.22, 0.53, 0.25],
    ),
  );

function Welcome() {
  return (
    <div className="pad">
      <h2>Dear ImReact: docking panels</h2>
      <p>Everything here is a panel you can rearrange.</p>
      <ul>
        <li><b>Drag a tab</b> to move one panel. Drop it on another tab bar, on a guide button, or near a panel's edge to split it.</li>
        <li><b>Drag the empty part of a tab bar</b> to move the whole group.</li>
        <li><b>Drop outside every panel</b> to float it in a window. Resize windows from any edge or corner.</li>
        <li>Use the <b>guide buttons on the outer edges</b> to dock across the whole area.</li>
        <li>Press <kbd>Esc</kbd> while dragging to cancel.</li>
        <li>Tabs: <kbd>←</kbd> <kbd>→</kbd> to switch, <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>←</kbd>/<kbd>→</kbd> to reorder, <kbd>Delete</kbd> to close. Middle-click closes too.</li>
        <li>Dividers: focus with <kbd>Tab</kbd>, resize with arrow keys (<kbd>Shift</kbd> for bigger steps).</li>
      </ul>
      <p className="muted">Your layout is saved in this browser. Use “Reset layout” to start over.</p>
    </div>
  );
}

function Counter() {
  const [n, setN] = React.useState(0);
  const panel = usePanel();
  return (
    <div className="pad">
      <h2>State survives moves</h2>
      <div className="big-count">{n}</div>
      <button type="button" onClick={() => setN((v) => v + 1)}>Add one</button>{" "}
      <button type="button" onClick={() => panel.float()}>Float this panel</button>
      <p className="muted" style={{ marginTop: 10 }}>
        Count up, then drag this tab anywhere. The number stays, because panels are never remounted when they move.
      </p>
      <p>
        <span className="pill">{panel.isFloating ? "floating" : "docked"}</span>
      </p>
    </div>
  );
}

function Scene() {
  const ref = React.useRef<HTMLCanvasElement>(null);
  React.useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let frame = 0;
    let raf = 0;
    const draw = () => {
      const { clientWidth: w, clientHeight: h } = canvas;
      const dpr = window.devicePixelRatio || 1;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = "#11141a";
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "rgba(120,140,180,0.15)";
      for (let x = 0; x < w; x += 24) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
      for (let y = 0; y < h; y += 24) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
      const t = frame++ / 60;
      for (let i = 0; i < 5; i++) {
        const a = t * (0.6 + i * 0.15) + i;
        ctx.fillStyle = `hsl(${210 + i * 25} 80% 60%)`;
        ctx.beginPath();
        ctx.arc(w / 2 + Math.cos(a) * w * 0.3, h / 2 + Math.sin(a * 1.3) * h * 0.3, 10 + i * 3, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, []);
  return <canvas ref={ref} className="scene" aria-label="Animated scene preview" />;
}

const OBJECTS = ["Main Camera", "Directional Light", "Player", "Enemy Spawner", "Terrain", "UI Canvas"];

function Hierarchy({ selected, onSelect }: { selected: string; onSelect: (s: string) => void }) {
  return (
    <ul className="log" role="listbox" aria-label="Scene objects">
      {OBJECTS.map((o) => (
        <li
          key={o}
          role="option"
          aria-selected={o === selected}
          tabIndex={0}
          onClick={() => onSelect(o)}
          onKeyDown={(e) => e.key === "Enter" && onSelect(o)}
          style={{ cursor: "pointer", fontWeight: o === selected ? 700 : 400, color: o === selected ? "#7aa7ff" : undefined }}
        >
          {o}
        </li>
      ))}
    </ul>
  );
}

function Inspector({ selected }: { selected: string }) {
  const [pos, setPos] = React.useState({ x: 0, y: 0, z: 0 });
  return (
    <div className="pad">
      <h2>{selected}</h2>
      <p className="muted">This panel gets the selection from the Hierarchy panel through normal React props.</p>
      <details className="foldout" open>
        <summary>Transform</summary>
        {(["x", "y", "z"] as const).map((k) => (
          <label className="field" key={k}>
            <span>Position {k.toUpperCase()}</span>
            <input type="number" value={pos[k]} onChange={(e) => setPos({ ...pos, [k]: Number(e.target.value) })} />
          </label>
        ))}
      </details>
      <details className="foldout">
        <summary>Renderer</summary>
        <label className="field">
          <span>Material</span>
          <select defaultValue="Standard">
            <option>Standard</option>
            <option>Unlit</option>
            <option>Toon</option>
          </select>
        </label>
        <label className="field">
          <span>Visible</span>
          <input type="checkbox" defaultChecked />
        </label>
      </details>
    </div>
  );
}

function Widgets() {
  return (
    <div className="pad">
      <h2>Widget gallery</h2>
      <p>Dear ImReact is starting with docking. These are planned next:</p>
      <ul>
        <li>Searchable tree menus</li>
        <li>Inspector widgets: foldout sections, typed fields, arrays, sliders</li>
        <li>List editors and data grids</li>
      </ul>
      <p className="muted">Each one will get its own panel here as it lands.</p>
    </div>
  );
}

function LayoutJson({ layout }: { layout: DockLayout }) {
  return <pre className="json">{JSON.stringify(layout, null, 2)}</pre>;
}

function Log({ entries }: { entries: string[] }) {
  return (
    <ul className="log" aria-live="polite">
      {entries.length === 0 ? <li className="muted">Layout changes show up here.</li> : null}
      {entries.map((e, i) => (
        <li key={i}>{e}</li>
      ))}
    </ul>
  );
}

const TITLES: Record<string, string> = {
  welcome: "Welcome",
  widgets: "Widgets",
  hierarchy: "Hierarchy",
  scene: "Scene",
  counter: "Counter",
  log: "Log",
  layout: "Layout JSON",
  inspector: "Inspector",
};

function App() {
  const dock = usePersistentLayout(STORAGE_KEY, defaultLayout, { knownPanels: Object.keys(TITLES) });
  const [selected, setSelected] = React.useState(OBJECTS[2]);
  const [log, setLog] = React.useState<string[]>([]);
  const [light, setLight] = React.useState(false);

  const panels: PanelRegistry = {
    welcome: { title: TITLES.welcome, content: <Welcome />, closable: false },
    widgets: { title: TITLES.widgets, content: <Widgets /> },
    hierarchy: { title: TITLES.hierarchy, content: <Hierarchy selected={selected} onSelect={setSelected} /> },
    scene: { title: TITLES.scene, content: <Scene /> },
    counter: { title: TITLES.counter, content: <Counter /> },
    log: { title: TITLES.log, content: <Log entries={log} /> },
    layout: { title: TITLES.layout, content: <LayoutJson layout={dock.layout} /> },
    inspector: { title: TITLES.inspector, content: <Inspector selected={selected} /> },
  };

  const open = new Set(getPanelIds(dock.layout));
  const closed = Object.keys(TITLES).filter((id) => !open.has(id));

  const onLayoutChange = (next: DockLayout) => {
    const before = getPanelIds(dock.layout).length;
    const after = getPanelIds(next).length;
    const msg =
      after < before
        ? "Closed a panel"
        : next.floating.length !== dock.layout.floating.length
          ? `Floating windows: ${next.floating.length}`
          : "Layout changed";
    setLog((l) => [`${new Date().toLocaleTimeString()}  ${msg}`, ...l].slice(0, 50));
    dock.onLayoutChange(next);
  };

  return (
    <div className={`app${light ? " light" : ""}`}>
      <div className="menubar" role="toolbar" aria-label="Demo controls">
        <div className="brand">
          Dear <span>ImReact</span>
        </div>
        <select
          aria-label="Open a closed panel"
          value=""
          disabled={closed.length === 0}
          onChange={(e) => e.target.value && dock.addPanel(e.target.value)}
        >
          <option value="">{closed.length ? "Open panel…" : "All panels open"}</option>
          {closed.map((id) => (
            <option key={id} value={id}>
              {TITLES[id]}
            </option>
          ))}
        </select>
        <button type="button" onClick={() => dock.reset()}>Reset layout</button>
        <button type="button" onClick={() => setLight((v) => !v)}>{light ? "Dark theme" : "Light theme"}</button>
        <div className="spacer" />
        <a href="https://github.com/Patrick-W-McMahon/dear-imreact">GitHub</a>
      </div>
      <div className="workspace">
        <DockArea
          className={light ? "imr-theme-light" : undefined}
          panels={panels}
          layout={dock.layout}
          onLayoutChange={onLayoutChange}
          emptyContent="Every panel is closed. Open one from the menu."
          aria-label="Demo workspace"
        />
      </div>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
