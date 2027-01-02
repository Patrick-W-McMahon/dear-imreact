<p align="center"><img src=".github/banner.svg" alt="Dear ImReact: reusable widgets for React"></p>
<p align="center">
  <img src="https://img.shields.io/github/last-commit/Patrick-W-McMahon/dear-imreact/main?style=flat" alt="Latest commit on main">
  <img src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2FPatrick-W-McMahon%2Fdear-imreact%2Fmain%2Fpackage.json&amp;query=%24.peerDependencies.react&amp;label=React&amp;logo=react&amp;logoColor=white&amp;color=087EA4&amp;style=flat" alt="Supported React versions">
  <a href="#install-with-npm"><img src="https://img.shields.io/badge/npm-compatible-CB3837?logo=npm&amp;logoColor=white&amp;style=flat" alt="npm compatible: install from GitHub or a local package"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/Patrick-W-McMahon/dear-imreact?color=29764E&amp;style=flat" alt="GitHub repository license"></a>
</p>
<p align="center">
  <a href="https://patrick-w-mcmahon.github.io/dear-imreact/"><img src="assets/live-demo.svg" alt="Open the live Dear ImReact demo" width="177" height="37"></a>
</p>

# Dear ImReact

Dear ImReact is a React component library for editors, admin tools, and desktop-style web apps. Use a single widget in an existing page, or combine dockable panels, trees, forms, and controls in one workspace. Your application owns the data and decides how edits are saved.

[![Widget preview: a dockable editor with an asset tree, card gallery, and light settings](assets/widget-preview.svg)](https://patrick-w-mcmahon.github.io/dear-imreact/)

**Project status:** Early preview. The [interactive catalog](https://patrick-w-mcmahon.github.io/dear-imreact/) is public, but there is no npm release yet. Component APIs may change as the library develops.

### Color picker layouts

Set `layout` on `ColorPicker` (or a `SchemaForm` color field): `"wheel"` is the original default, `"spectrum"` uses a wide hue/saturation plane with a separate lightness slider, `"square"` uses a saturation/brightness square, `"triangle"` uses hue, white and black corners (both with vertical hue and brightness controls), and `"compact"` keeps the sliders and swatches but omits the color surface. All layouts retain color entry, presets, and saved colors.

## Component catalog

Each demo has an interactive preview and a **React example** panel you can expand to read or copy the source.

### Workspace and navigation

| Component | What to try |
| --- | --- |
| [Docking Workspace](https://patrick-w-mcmahon.github.io/dear-imreact/#docking) | Try complex layouts, drag panels out and back, and lock their positions. |
| [DockArea](https://patrick-w-mcmahon.github.io/dear-imreact/#dock-area) | Try the optional docking API and save or restore a layout. |
| [Breadcrumbs](https://patrick-w-mcmahon.github.io/dear-imreact/#breadcrumbs) | Navigate a long path with a keyboard-friendly overflow. |\n| [Diagram Canvas](https://patrick-w-mcmahon.github.io/dear-imreact/#diagram-canvas) | Arrange states with keyboard or drag and inspect directed connections. |
| [Responsive Navigation](https://patrick-w-mcmahon.github.io/dear-imreact/#responsive-navigation) | Reuse one menu as a sidebar, rail, or phone overlay. |
| [Pagination](https://patrick-w-mcmahon.github.io/dear-imreact/#pagination) | Jump to a numbered page with automatic ellipses. |
| [Tree View](https://patrick-w-mcmahon.github.io/dear-imreact/#tree-view) | Browse and search folders, or try classic connector lines and square expand controls. |
| [Collapsible Panel](https://patrick-w-mcmahon.github.io/dear-imreact/#collapsible-panel) | Collapse content without losing its state. |
| [Pan and Zoom Viewport](https://patrick-w-mcmahon.github.io/dear-imreact/#pan-zoom) | Pan and zoom a canvas or diagram. |
| [Glass Panel](https://patrick-w-mcmahon.github.io/dear-imreact/#glass-panel) | Compare frosted and opaque surfaces. |
| [Card Grid](https://patrick-w-mcmahon.github.io/dear-imreact/#card-grid) | Arrange responsive cards with optional action rails. |
| [Adaptive Split View](https://patrick-w-mcmahon.github.io/dear-imreact/#adaptive-split-view) | Switch between two panes on phones without losing edits. |
| [Canvas 2D](https://patrick-w-mcmahon.github.io/dear-imreact/#canvas-2d) | Try layered atlas sprites, animation, and pointer selection. |
| [Canvas3D](https://patrick-w-mcmahon.github.io/dear-imreact/#canvas-3d) | Compare [in-canvas controls](https://patrick-w-mcmahon.github.io/dear-imreact/canvas3d-preview.html) with [external controls](https://patrick-w-mcmahon.github.io/dear-imreact/canvas3d-preview.html?controls=external) that drive the same viewer. Try the [scene environment demo](https://patrick-w-mcmahon.github.io/dear-imreact/canvas3d-preview.html?scene=environment) for sky, ground, and lighting. |
| [Media Gallery](https://patrick-w-mcmahon.github.io/dear-imreact/#media-gallery) | Browse images and video with thumbnails and preview arrows. Video never autoplays. |

### Controls and commands

| Component | What to try |
| --- | --- |
| [Markdown Viewer](https://patrick-w-mcmahon.github.io/dear-imreact/#markdown-viewer) | Read a safe Markdown subset and copy fenced code. |\n| [Menu Bar](https://patrick-w-mcmahon.github.io/dear-imreact/#menu-bar) | Open anchored dropdown menus with mouse or keyboard. |
| [Ribbon](https://patrick-w-mcmahon.github.io/dear-imreact/#ribbon) | Compare wrapping, scrolling, and a responsive More menu for command groups. |
| [Context Menu](https://patrick-w-mcmahon.github.io/dear-imreact/#context-menu) | Open item actions by right-click or Shift+F10. |
| [Searchable Dropdown](https://patrick-w-mcmahon.github.io/dear-imreact/#combobox) | Search and select from a dropdown. |
| [Searchable Palette](https://patrick-w-mcmahon.github.io/dear-imreact/#searchable-palette) | Filter grouped commands or widgets by words or keywords and activate one with the keyboard. |
| [Item Picker](https://patrick-w-mcmahon.github.io/dear-imreact/#item-picker) | Pick palettes, images, or animated backgrounds with a floating chooser. |
| [Before / After Viewer](https://patrick-w-mcmahon.github.io/dear-imreact/#before-after-viewer) | Compare two aligned views by dragging a divider or using the keyboard. |
| [Color Picker](https://patrick-w-mcmahon.github.io/dear-imreact/#color-picker) | Choose a wheel, spectrum, square, triangle, or compact layout with shared formats and presets. |
| [Filter Bar](https://patrick-w-mcmahon.github.io/dear-imreact/#filter-bar) | Try related filters, a searchable option list, and a live result count. |
| [Switch and Button Group](https://patrick-w-mcmahon.github.io/dear-imreact/#toggle-controls) | Try switches, highlighted segments, and a split button. |
| [Number Controls](https://patrick-w-mcmahon.github.io/dear-imreact/#number-controls) | Edit a number with inputs, sliders, scrub fields, or dials. |
| [Quick Actions](https://patrick-w-mcmahon.github.io/dear-imreact/#quick-actions) | Attach a compact action rail to content. |

### Data, graphs, and code

| Component | What to try |
| --- | --- |
| [Spreadsheet Viewport](https://patrick-w-mcmahon.github.io/dear-imreact/#spreadsheet-viewport) | Freeze panes, select ranges or headers, format typed values, and style selected cells with fills, borders, and fonts. |
| [Data Grid](https://patrick-w-mcmahon.github.io/dear-imreact/#data-grid) | Edit cells in a conventional data table. |
| [Editable List](https://patrick-w-mcmahon.github.io/dear-imreact/#editable-list) | Add, remove, and edit items inline. |
| [Schema Form](https://patrick-w-mcmahon.github.io/dear-imreact/#schema-form) | Build forms with grouped fields and reusable controls. |
| [Telemetry and Capabilities](https://patrick-w-mcmahon.github.io/dear-imreact/#telemetry) | Present bounded measurements in four styles, or show model capabilities without guessing. |
| [Volume Meter](https://patrick-w-mcmahon.github.io/dear-imreact/#volume-meter) | Display a normalized level with an analog needle, bar, or segments, without capturing audio. |
| [Charts](https://patrick-w-mcmahon.github.io/dear-imreact/#basic-charts) | Compare vertical, horizontal, grouped, and stacked bars; line, area, pie, donut, bubble, and candlestick charts; and package and language breakdowns. |
| [Relationship Graph](https://patrick-w-mcmahon.github.io/dear-imreact/#relationship-graph) | Read, pan, zoom, and select nodes in a connected graph. |
| [Node Graph Editor](https://patrick-w-mcmahon.github.io/dear-imreact/#node-graph-editor) | Connect typed ports, move and resize controlled nodes, and edit edges without graph execution. |
| [Organization Chart](https://patrick-w-mcmahon.github.io/dear-imreact/#org-chart) | Collapse branches and inspect a reporting hierarchy. |
| [Code View](https://patrick-w-mcmahon.github.io/dear-imreact/#code-view) | View syntax-colored JavaScript, TypeScript, JSX, Python, or JSON; customize token colors with [syntaxColors](docs/code-view.md). Plain-text editing, line numbers, minimap, and Copy. |

### Windows and feedback

| Component | What to try |
| --- | --- |
| [Window Dialogs](https://patrick-w-mcmahon.github.io/dear-imreact/#window-dialogs) | Compare native dialogs, floating title bars, and movable taskbar windows. |
| [Toast Notifications](https://patrick-w-mcmahon.github.io/dear-imreact/#toast) | Try position pickers, rich bodies, icons, and timed countdown bars. |
| [Countdown Display](https://patrick-w-mcmahon.github.io/dear-imreact/#countdown) | Try timers with caller-controlled behavior or custom readouts. |

## Install with npm

Dear ImReact is not published to the npm registry yet. To use the current preview in a React project, install it from GitHub:

~~~sh
npm install "git+https://github.com/Patrick-W-McMahon/dear-imreact.git#main"
~~~

For a reproducible installation, replace `main` with the commit you want to use. The package expects React and React DOM 18.2+ or 19.

~~~tsx
import { Workspace, stack } from "dear-imreact";
import "dear-imreact/style.css";
~~~

For a local build, run `npm install` and then `npm pack` in a checkout. Install the resulting `.tgz` file in your React project with `npm install /path/to/the-package.tgz`. The tarball already contains the JavaScript, types, and stylesheet.

- [Audio Visualizer](https://patrick-w-mcmahon.github.io/dear-imreact/#audio-visualizer): Render caller-supplied audio data with retro and voice presets.

## Run the catalog locally

You’ll need Node.js, npm, and Git.

~~~sh
git clone https://github.com/Patrick-W-McMahon/dear-imreact.git
cd dear-imreact
npm install
npm test
npm run demo:build
~~~

Open `demo-dist/index.html` in your browser. The built catalog runs locally without a development server. For component sources, see [`src/`](src/); for runnable JSX examples, see [`demo/examples/`](demo/examples/). The catalog’s package imports show the intended public API; they are not instructions to install a published npm package.

## Compose your own interface

### Workspace layout and appearance

Drag a tab to reorder it, move it into another group, or dock it along an edge. Drag the blank header to move the whole group. To control which tabs can close, set `closableTabs` on the workspace or override it with a panel’s `closable` flag.

Enable `allowFloating` to let a tab become a movable panel inside the workspace. Select a tab and click **Float** (or hold Alt while dragging it), move it by its header, and drop it on another tab strip. The **Dock** button returns it to its original group when that group still exists. Use `floatingPanels` and `onFloatingPanelsChange` if your app needs to save or reset the positions.

Set `headerActions` on a panel to put that panel's controls in its header. Only the active tab's actions are shown, and they travel with the panel when it floats. The controls sit outside the tab list in a labeled group and do not start a drag. They remain available when the layout is locked, including for a single panel whose header would otherwise be hidden. Each panel can be typed as `WorkspacePanel`.

~~~tsx
const panels: Record<string, WorkspacePanel> = {
  layers: {
    title: "Layers",
    content: <LayerList />,
    headerActions: <button type="button" onClick={addLayer}>Add layer</button>,
  },
};
~~~

Use `theme` to customize a workspace without changing its layout. For example, this gives a light workspace square tabs:

~~~tsx
<Workspace
  {...workspaceProps}
  theme={{ ...lightTheme, tabRadius: "0px", accent: "#5b3ab8" }}
/>
~~~

Set a positive `theme.tabRadius` for rounded tabs, or use `tabShape="cut-start"` or `tabShape="cut-end"` for a diagonal edge.

### Forms and standalone controls

Pass `sections`, `values`, and `onChange` to `SchemaForm`. Each field declares its data type and can choose a control. A numeric field, for example, can use a plain input or request a `slider`, `scrub`, or `dial`. Set `disclosure` on a section to use the built-in Collapsible Panel, or supply a custom renderer to embed another widget such as Editable List.

`NumberInput`, `NumberSlider`, `NumberScrub`, and `NumberDial` are also available individually. Use `--di-slider-active` and `--di-slider-track` to theme the shared slider, and `--di-scrub-width` to size the draggable number box.

Color Picker can be used on its own or as a Schema Form text field with `control: "color"`. Choose the allowed `formats` (hex, RGB, or HSL), provide presets, and use `savedColors` with `onSavedColorsChange` if the app needs to persist favorites. The picker uses React DOM and is intended for browser-rendered interfaces.

### Lists, tables, and action rails

- **Editable List:** Give each item a stable ID with `getItemId`. Use `onAdd` and `onRemove` to update your records. Set `variant="tabbed"` for an attached tray or `variant="header"` for actions alongside the title. Use `trayJoin="curved"` for a softer join on the tabbed tray.
- **Data Grid:** Define columns and give each row a stable ID with `getRowId`. Set a column’s `editor` to `text` or `number` and apply proposed edits through `onCellChange`. Enter saves and Escape cancels.
- **Quick Actions:** Give each action an accessible label and an `onAction` callback. Use `presentation="overlay"` to place the rail inside the host edge or leave the default adjacent presentation for a pop-out. Set `side="start"` to move it to the opposite edge. Customize the rail and its host outline with the `--di-rail-*` and `--di-action-frame-*` CSS properties.

## Contributing

Use [GitHub Issues](https://github.com/Patrick-W-McMahon/dear-imreact/issues) for bug reports, feature ideas, and documentation suggestions. For a bug, include the affected component, browser, expected behavior, and a small reproduction. Leave private data out of examples.

See the [Contributing guide](CONTRIBUTING.md) and [Code of Conduct](CODE_OF_CONDUCT.md).

## License

[MIT](LICENSE).

### Organization Chart

The demo catalog includes a corporate example under **Organization Chart**
(`#org-chart`). Build it with `npm run demo:build` and open `demo-dist/index.html`.

`OrgChart` takes stable `id` and optional `parentId`, `label`, and optional `detail`
and `tone`. Pass `selectedId` and `onSelect` to own selection;
`onActivate` fires when a person card is activated. Use `collapsedIds` and
`onCollapsedChange` to store local view state, or `defaultCollapsedIds` for
an uncontrolled chart. `viewport`/`onViewportChange` work like the other
pan/zoom components. For custom visual fields, pass `renderNode` (contents
only, not nested controls). Customize the layout with `nodeWidth`, `nodeHeight`,
`className` and the `--di-org-viewport-height` CSS token.

Unknown managers are shown as top-level entries; each circular branch has one
connection omitted, without dropping anyone. Invalid or duplicate IDs and
charts over 500 entries produce a safe unavailable state. The widget only
renders the records provided to it.

### Glass Panel

Open the Glass Panel example in the component catalog at #glass-panel.
Use GlassPanel for an optional tinted surface with a named heading. The
component accepts heading, headingLevel, description, children, and actions.
Choose a section (default) or article; tune tone, theme, and optional glow.
Ordinary links and buttons retain all of their behavior. The panel never
acts like a modal, receives focus on its own, or runs animations.

The auto theme follows the current color scheme in modern browsers and
the system color preference as a fallback. Use theme="light" or theme="dark"
for an explicit host theme. Tokens such as --di-glass-solid, --di-glass-tint,
--di-glass-outline, --di-glass-text, --di-glass-muted, and --di-glass-blur
are scoped to the surface. It defaults to an opaque value without blur
support, in forced colors, or when reduced transparency is requested;
translucent={false} also forces the opaque version.

Spreadsheet Viewport supports opt-in whole-header selections. Supply
onHeaderSelect(range, target, event) alongside the controlled selection;
row and column indices are zero-based and the returned range uses inclusive
logical coordinates, even for filtered or virtualized views.

A cell can supply value and format instead of text. Built-in format metadata
supports currency, percent, and Date display. The optional formatCell callback
receives the raw value, metadata, and address; return undefined for the built-in
formatter or raw display. Existing explicit text and per-cell style/className
keep their behavior. Formatting does not write or calculate workbook values.

Ribbon layout defaults to wrapping. Set "overflow=menu" on the Ribbon to keep whole trailing groups in a keyboard-accessible More menu at narrow widths. Use "overflow=scroll" to preserve the existing horizontal rail.

### Searchable Palette

Pass stable group and item IDs, labels, optional keywords and an `onActivate(id)` callback. The palette filters and navigates the supplied items; the host decides what the ID does. It can stay inline or mount inside an existing dialog. Escape clears a nonempty query by default; pass `onEscape` to let the host close a dialog and restore focus.

### Before / After Viewer

Pass two presentational React layers to `BeforeAfterViewer`. The same responsive box is used for both, so layers should use matching dimensions, pan and zoom. The widget clips the before layer and does not alter either layer. For images, supply appropriate alt text or use empty alt text for decoration. Keep interactive controls outside the comparison.

`position` and `onPositionChange` let the host control the percentage visible on the left; omit `position` for internal state, with `defaultPosition` optionally overriding the midpoint. The divider is keyboard accessible as a native range input. Customize labels and `aspectRatio` for the subject matter.

### Filter Bar

Use `FilterBar` with host-owned `facets`, `values`, and a live matching and total count. Handle `onChange(facetId, value)` and `onClear` in the host; `null` means the facet is cleared. When a parent filter changes, the host can supply new options and clear any dependent values in the same update. Set `searchable: true` on longer option lists to reuse the accessible Combobox, and use `formatCount` to localize the announcement.

### Optional navigation title

Pass `title="Document Editor"` to either `MenuBar` or `Ribbon` to display plain text before the first menu or ribbon tab. Omit it (or pass blank text) to keep the original layout. The title is not a command and never becomes a keyboard stop.

## Optional DockArea API

The existing Workspace API and saved layouts are unchanged. Import DockArea
from dear-imreact/docking and its stylesheet from dear-imreact/docking.css
to opt into the separate docking model for new layouts. Workspace and DockArea
layout formats are not interchangeable. Save DockArea layouts with
serializeLayout and restore them with parseLayout.

The DockArea sources under src/docking, their stylesheet, and the banner
were carried over from the docking-panel prototype. They retain its
Apache-2.0 license (see LICENSE.docking). The rest of this project remains MIT.

### Live artwork in the item picker

Use `presentation="media"` on `FloatingItemPicker` for a full-width selected preview and large captioned tiles. The same option works on the card variant of `ItemPicker`. Existing choices keep their standard layout unless you opt in.

```jsx
<FloatingItemPicker
  label="Background Animation"
  presentation="media"
  searchable
  value={background}
  sections={sections}
  onPick={setBackground}
  renderItemPreview={(item, { motionAllowed }) =>
    item.value === "none" ? null :
      <BackgroundArtwork item={item} animate={motionAllowed} />
  }
/>
```

Supply a still or pause the renderer when `motionAllowed` is false. The picker allows tile motion only while the tile is visible, the document is visible, and reduced motion is off. Closing the floating panel unmounts its tiles. The selected trigger reuses `renderItemPreview` unless you supply `renderTriggerPreview`; it pauses while the panel is open. Renderers are decorative and should not contain interactive controls. To offer no animation, include a regular choice labeled **None**.

### One renderer for all item picker surfaces

Pass `renderItem(item, { surface, motionAllowed })` to `ItemPicker` or `FloatingItemPicker` to render the closed trigger (`trigger`), item tiles (`tile`) and the committed preview (`preview`) from one callback. Surface-specific callbacks (`renderTriggerPreview`, `renderItemPreview` and `renderSelectedPreview`) take precedence for their own surface. Tiles and triggers fall back to the item's `preview` when the renderer returns nothing. Use `ItemPickerTriggerPreview` inside an application-owned trigger. Set `triggerAppearance="square"` on `FloatingItemPicker` for a compact visual trigger; its size can be set with `--di-picker-trigger-size`. If the selected item has no artwork, the standard text trigger is shown.

### Mount an item picker in a plain DOM host

`mountItemPicker(element, props)` mounts a controlled `ItemPicker` into an element owned by a non-React application. The element's existing children are kept as fallback content. Call `update(props)` to change the selection or choices, `focus()` to focus the picker, and `dispose()` to remove it and restore the fallback. It returns `null` and restores the fallback if mounting fails.

`ItemPickerAppearancePreview` renders data-only previews for themes, images, workspace or sign-in layouts, and menu highlights. Theme colors must be literal hex or RGB colors. Images must be HTTP(S) addresses on the same origin as the host; set `baseUrl` when rendering on the server. Unsafe or broken images fall back to local layout artwork.

~~~tsx
const picker = mountItemPicker(element, {
  label: "Theme", value: "dark",
  sections: [{id: "themes", items: [{
    value: "dark", label: "Dark",
    preview: <ItemPickerAppearancePreview appearance={{kind: "theme", background: "#111827", accent: "#78baff"}} />,
  }]}],
  onPick: next => saveTheme(next),
});
~~~

### Theme the Canvas 3D pop-outs

Scope these CSS custom properties to a Canvas 3D wrapper (or use its `className`). The pop-out surface, text and border also inherit the shared `--di-surface`, `--di-text` and `--di-border` tokens when available. This does not change the rendered 3D scene.

```css
.my-viewer {
  --di-canvas3d-menu-bg: #20172f;
  --di-canvas3d-menu-text: #faf3ff;
  --di-canvas3d-menu-border: #6d5687;
  --di-canvas3d-menu-radius: 8px;
  --di-canvas3d-menu-hover: #38284b;
  --di-canvas3d-menu-selected: #573a75;
  --di-canvas3d-menu-selected-text: #fff;
  /* Optional: a CSS image, such as a gradient or a texture URL. */
  --di-canvas3d-menu-texture: linear-gradient(140deg, #ffffff12, transparent);
}
```

Use `--di-canvas3d-menu-scroll-thumb` and `--di-canvas3d-menu-scroll-track` to override the menu scrollbars. Set `--di-canvas3d-backdrop` to the same CSS background for embedded and fullscreen views.

Buttons and selects inside the menus follow the same palette. Override `--di-canvas3d-menu-control-bg`, `--di-canvas3d-menu-control-text`, `--di-canvas3d-menu-control-border`, `--di-canvas3d-menu-control-radius` or `--di-canvas3d-menu-control-focus` when those controls need their own treatment.

### Floor grid and feet axes

Pass `floorGuide={{grid:{},axes:{}}}` and `defaultView={{grid:false,floorAxes:false}}` for independent world-space guides. Use `createCanvas3DFloorGuide(THREE, scene)` in the renderer adapter and call `update(view, sceneOptions?.floorGuide, {origin, distance})` with a floor point and the camera's framing distance. Other renderers can use the same options. Set `features.floorAxes=false` to disable the axes control, independently of `features.grid` and the corner `gizmo`. Dispose the guide with the renderer.

### Viewport text labels

Pass `textOverlays={[{id: 'hint', position: 'top-left', text: 'Drag to orbit'}]}`. Each label accepts one of the four corner positions and an optional `offset: [x, y]` in pixels. Update the text through React props (for example from `onViewChange`). Labels have white text on a translucent black backing, do not intercept input, and can be themed with `--di-canvas3d-label-bg` and `--di-canvas3d-label-text`. No labels are rendered by default.

The command ref also supports `setTextOverlay({id, text, position, offset})` and `removeTextOverlay(id)`. Call `setTextOverlay` again with the same ID to update or move a label.

For exact XY placement, call `commands.current?.setHudText('label', 24, 36, 'Some text')`. Coordinates are CSS pixels from the top-left of the canvas. A position of `{x: 24, y: 36}` also works in `setTextOverlay` or the prop. Text is always rendered literally, never as HTML.

### Audio Visualizer

`AudioVisualizer` displays a frame supplied by your app. It does not open a microphone,
play audio, create an `AudioContext`, or run its own animation loop. The catalog uses
silent simulated input with no media assets.

- `frame.spectrum`: magnitude bins from low to high, normalized to 0–1.
- `frame.waveform`: time-domain samples normalized to −1 through 1.
- `frame.level`: optional loudness (0–1); Voice Pulse can instead derive this from the frame.
- `preset`: `retro-bars`, `retro-traffic`, `level-meter`, `level-meter-vertical`, `oscilloscope`, `voice-pulse`, `radial-spectrum`, `radial-traffic`,
  `neon-ambience`, `particle-field`, `dot-plane`, `spikes`, `perspective-wave`, `mini-spectrum`, or `neon-vortex`. These are original,
  Windows Media Player- and Winamp-era-inspired styles, not bundled plugins.
- Retro Traffic and Level Meter use fixed green, yellow, and red display zones. These do not detect clipping.
- Pass your own `(frame) => SVG elements` function as the preset to extend it without
  changing the widget. Theme it with CSS `color`, a class or inline styles.
- Give it a `label` if it conveys information; otherwise it is decorative.

For an existing `<audio>` element, the app can create its Web Audio context and
media element source once, after a user gesture. Route the source through an
`AnalyserNode` to the destination so playback remains audible. Read
`getByteFrequencyData` (divide by 255) and `getFloatTimeDomainData` each update
and pass a frame to the component. If an audio graph already exists, tap that
graph rather than wrapping the same element again. Cross-origin media needs
CORS permission for Web Audio access.

### Live event-driven Volume Meter

`LiveVolumeMeter` displays readings from an existing CustomEvent. It subscribes only while `enabled`, visible and on a visible page, combines updates into animation frames, and clears readings after `staleAfterMs` (650 ms by default). Change `contextKey` to discard the previous context's reading. Use `readEvent` to accept or reject events supplied by the host. Set `storageKey` to remember the selected style when local storage is available. Like `VolumeMeter`, it never opens an audio device.

~~~tsx
<LiveVolumeMeter
  eventName="audio-level"
  contextKey={conversationId}
  storageKey="audio-meter-style"
  readEvent={(event) => {
    const detail = (event as CustomEvent).detail;
    return detail?.measured ? {level: detail.level, label: "Reply volume"} : null;
  }}
/>
~~~

### Adjustable Volume Meter

`VolumeMeter` has two color-meter variants: `color-horizontal` and
`color-vertical`. Provide a normalized `level` and an `onLevelChange`
callback for pointer and keyboard adjustment. Without the callback, the
same variants display a read-only level. The host owns the volume; the
widget never changes system audio or opens an audio device.

Choose a meter-face effect with `face="amber"`, `"phosphor"`, `"ice"`,
`"ruby"`, or `"matte"`. Omitting it preserves the original finish.
The face effect is independent of the meter style, theme, and reading.

The non-glowing `plastic-black`, `plastic-yellow`, and `plastic-white`
faces evoke older computer cases. Supply `faceColor` (a CSS color) or
`faceImage` (a CSS background image such as `url(texture.svg)` or a gradient)
to replace the built-in finish. Both can be supplied; the color sits behind
the image. The housing and meter controls are unaffected.

For a dynamic face, pass a decorative React element to `faceContent`, such as
a canvas that your app draws into. The element fills the face behind the
markings and cannot intercept meter input. The app controls its animation.

Choose `variant="ham-radio"` for a black scale, white markings, and a sliding
indicator. Pass `needleColor` (or theme the `--di-vu-pointer` CSS token) to set
one solid pointer color independently of the level and face.

### Pagination

`Pagination` is controlled and uses one-based page numbers. It emits the requested
page through `onPageChange`; the host owns selection, navigation, and any data loading.
Choose `variant="numbered"` (default), `"compact"`, or `"jump"`.
Use `showFirstLast` for explicit First and Last buttons and `siblingCount` to
change the number of neighbors in the numbered layout. With fewer than two pages
it renders nothing.

```tsx
<Pagination page={page} pageCount={pageCount} onPageChange={setPage} />
```

### Adaptive Split View

Use `AdaptiveSplitView` with labeled `primary` and `secondary` pane content. It measures its own width: equal panes from 960px, a 40/60 split from 600px, and a pane switcher below 600px. Both pane trees stay mounted, so switching does not discard unsaved input. Use `activePane` and `onActivePaneChange` for a controlled selection, or `defaultActivePane` for a local default. The host owns the pane content and its data.

### Responsive Navigation

Pass one set of `items` and the current `activeId` to the shell. It chooses a
sidebar, rail, or top-bar overlay from the container width (default cutoffs 600
and 960 pixels). Links are native and routing/permissions remain in the app.
`collapsed` and `onCollapsedChange` optionally let the host own the wide-layout
preference. The workspace children stay mounted when navigation changes.


## Hosting existing DOM panels

`createPanelDepot(nodes)` parks existing DOM nodes in a hidden container while keeping them connected to the document. `HostedPanel` moves a parked node into a workspace slot while that slot is mounted, and parks it again when the slot unmounts. `restore()` puts every node back at its original position.

```jsx
const depot = createPanelDepot({tools, canvas});
const panels = {
  tools: {title: "Tools", content: <HostedPanel depot={depot} name="tools" />},
  canvas: {title: "Canvas", content: <HostedPanel depot={depot} name="canvas" />},
};
// Later, when the workspace is removed:
depot.restore();
```
