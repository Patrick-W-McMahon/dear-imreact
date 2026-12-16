<p align="center">
  <img src=".github/banner.svg" alt="Dear ImReact: Dear ImGui-style UI toolkit for React" width="100%">
</p>

<p align="center">
  <a href="LICENSE"><img alt="License: Apache 2.0" src="https://img.shields.io/badge/license-Apache%202.0-blue.svg"></a>
  <img alt="React 18+" src="https://img.shields.io/badge/react-18%2B-61dafb.svg">
  <img alt="TypeScript" src="https://img.shields.io/badge/types-TypeScript-3178c6.svg">
  <img alt="Status: early development" src="https://img.shields.io/badge/status-early%20development-orange.svg">
</p>

<p align="center">
  <a href="https://patrick-w-mcmahon.github.io/dear-imreact/"><img src="https://raw.githubusercontent.com/Patrick-W-McMahon/dear-imreact/3527a0b4709a4983469540059122cad26fd7319d/assets/live-demo.svg" alt="Open the live Dear ImReact demo" width="177" height="37"></a>
</p>

# Dear ImReact

Dear ImReact is a UI toolkit for React, inspired by [Dear ImGui](https://github.com/ocornut/imgui). It gives you the building blocks of a desktop-style editor in the browser: dockable panels, tree menus and inspector widgets, all written in TypeScript and styled with plain CSS variables.

The first piece is a **docking panel system**: drag tabs to rearrange them, split panels side by side, tear them out into floating windows, and save the layout so it comes back next time.

**Try it in your browser: [the live demo](https://patrick-w-mcmahon.github.io/dear-imreact/).**

## Highlights

- **Drag and dock:** drop a tab on another tab bar, on a guide button, or near any edge to split. Drop it anywhere else to float it.
- **Tabs, splits and floating windows:** reorder tabs, resize splits, move and resize windows from any edge.
- **Panels keep their state:** a panel is never remounted when it moves, so forms, scroll positions and canvases stay as they were.
- **Serializable layouts:** a layout is plain JSON. Save it, load it, send it to a server.
- **Pointer, touch and keyboard:** built on Pointer Events, with full keyboard support and ARIA roles.
- **Controlled or uncontrolled:** keep the layout in your own state, or let the component hold it.
- **SSR safe:** renders on the server and picks up in the browser without a mismatch.
- **Themeable:** dark and light themes, all colors and sizes as `--imr-*` CSS variables.
- **No runtime dependencies** besides React.

## Quick start

```sh
npm install dearimreact
```

```tsx
import { DockArea, createLayout, row, column, tabs, type PanelRegistry } from "dearimreact";
import "dearimreact/styles.css";

const panels: PanelRegistry = {
  files: { title: "Files", content: <FileTree /> },
  editor: { title: "Editor", content: <Editor /> },
  preview: { title: "Preview", content: <Preview /> },
  console: { title: "Console", content: <Console />, closable: false },
};

const defaultLayout = createLayout(
  row([
    tabs(["files"]),
    column([tabs(["editor", "preview"]), tabs(["console"])], [0.7, 0.3]),
  ], [0.25, 0.75]),
);

export function App() {
  return (
    <div style={{ height: "100vh" }}>
      <DockArea panels={panels} defaultLayout={defaultLayout} />
    </div>
  );
}
```

`DockArea` fills its parent, so give the parent a height.

## Docking panels

### Panels

Every panel that can appear is listed in the `panels` registry by id. Panel content comes from your current props on every render, so it never goes stale.

```ts
interface PanelDefinition {
  title: React.ReactNode;
  content?: React.ReactNode;        // or:
  render?: () => React.ReactNode;   // called while the panel is mounted
  closable?: boolean;               // default true
  icon?: React.ReactNode;
}
```

Inside a panel, `usePanel()` tells you where the panel is and gives you commands for it:

```tsx
function Counter() {
  const panel = usePanel();
  return (
    <button onClick={() => panel.float()}>
      {panel.isFloating ? "Floating" : "Docked"}
    </button>
  );
}
```

### Layouts

A layout is a tree of tab groups and splits, plus a list of floating windows. Build one with the helpers:

| Helper | What it makes |
| ------ | ------------- |
| `tabs(["a", "b"], { active: "b" })` | A tab group |
| `row([...], sizes?)` | Children side by side |
| `column([...], sizes?)` | Children stacked top to bottom |
| `createLayout(root, floating?)` | A complete layout. `floating` takes `{ node, rect: { x, y, width, height } }` |
| `emptyLayout()` | A layout with nothing in it |

### Controlled layouts and saving

Use `useDockLayout` to keep the layout in your own state, or `usePersistentLayout` to also save it to `localStorage` and restore it on the next visit:

```tsx
function App() {
  const dock = usePersistentLayout("my-app-layout", defaultLayout, {
    knownPanels: Object.keys(panels),
  });

  return (
    <>
      <button onClick={() => dock.addPanel("console")}>Show console</button>
      <button onClick={dock.reset}>Reset layout</button>
      <DockArea panels={panels} layout={dock.layout} onLayoutChange={dock.onLayoutChange} />
    </>
  );
}
```

To store layouts somewhere else, use `serializeLayout(layout)` and `parseLayout(json, { knownPanels })`. `parseLayout` never throws: it drops panels your app no longer has, repairs broken data and falls back to an empty layout.

### Changing the layout from code

All layout functions are pure: they take a layout and return a new one.

| Function | What it does |
| -------- | ------------ |
| `addPanel(layout, id, target?)` | Adds a panel, by default next to the first group |
| `removePanel(layout, id)` | Removes a panel |
| `movePanel(layout, id, target)` | Moves a panel to a drop target |
| `activatePanel(layout, id)` | Shows a panel's tab and raises its window |
| `findPanel(layout, id)` | Where a panel is, or `null` |
| `getPanelIds(layout)` | Every open panel |

A drop target is one of:

```ts
{ kind: "tabs", nodeId, index? }                       // into a tab group
{ kind: "edge", nodeId, side: "left" | "right" | "top" | "bottom" }  // split a group
{ kind: "root", side }                                 // along the whole area's edge
{ kind: "float", rect }                                // a floating window
```

Inside a `DockArea`, `useDockApi()` gives any component the same commands.

### `DockArea` props

| Prop | Type | Default | Description |
| ---- | ---- | ------- | ----------- |
| `panels` | `PanelRegistry` | required | Every panel that can appear, by id |
| `layout` | `DockLayout` | | Controlled layout |
| `defaultLayout` | `DockLayout` | empty | Starting layout when uncontrolled |
| `onLayoutChange` | `(layout) => void` | | Called with every new layout |
| `dockRatio` | `number` | `0.5` | Share of the space a panel takes when docked against an edge |
| `dragThreshold` | `number` | `4` | Pixels the pointer moves before a drag starts |
| `emptyContent` | `ReactNode` | | Shown when nothing is docked |
| `className`, `style`, `aria-label` | | | Passed to the root element |

### Mouse, touch and keyboard

| Action | How |
| ------ | --- |
| Move a panel | Drag its tab |
| Move a whole group | Drag the empty part of its tab bar |
| Split | Drop on a guide button or near a panel's edge |
| Dock along the whole area | Drop on the guide buttons at the outer edges |
| Float | Drop outside every panel |
| Cancel a drag | <kbd>Esc</kbd> |
| Switch tabs | <kbd>←</kbd> <kbd>→</kbd> <kbd>Home</kbd> <kbd>End</kbd> |
| Reorder tabs | <kbd>Alt</kbd> + <kbd>Shift</kbd> + <kbd>←</kbd> / <kbd>→</kbd> |
| Close a tab | <kbd>Delete</kbd> or middle-click |
| Resize a split | Focus the divider, then arrow keys (<kbd>Shift</kbd> for bigger steps) |

### Theming

Import `dearimreact/styles.css` once. The default theme is dark. Add the `imr-theme-light` class to the `DockArea` for the light theme, or override any variable:

```css
.my-dock {
  --imr-tab-active-accent: #ff7a59;
  --imr-panel-bg: #101318;
  --imr-tab-height: 30px;
}
```

## Roadmap

- [x] Docking panels: tabs, splits, floating windows, saved layouts
- [ ] Searchable tree menus
- [ ] Inspector widgets in the style of game engine editors: foldouts, typed fields, arrays, sliders
- [ ] List editors and data grids

Ideas and requests are welcome in the [issues](https://github.com/Patrick-W-McMahon/dear-imreact/issues).

## Development

```sh
npm install
npm run demo        # the demo with hot reload
npm test
npm run build
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for the full guide and naming conventions.

## Support

If Dear ImReact helps you, a star on GitHub means a lot. Sponsorship options are coming soon.

## License

Dear ImReact is licensed under the [Apache License 2.0](LICENSE).

Copyright 2026 Patrick W. McMahon. If you redistribute Dear ImReact or a work based on it, the license asks you to keep the [NOTICE](NOTICE) file with it, which credits the original project.
