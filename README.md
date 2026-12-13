<p align="center"><img src="assets/banner.svg" alt="Dear ImReact: reusable widgets for React"></p>
<p align="center">
  <a href="https://patrick-w-mcmahon.github.io/dear-imreact/"><img src="https://img.shields.io/badge/demo-open%20catalog-315782?style=flat" alt="Open the live Dear ImReact demo"></a>
</p>
<p align="center">
  <img src="https://img.shields.io/badge/status-early%20preview-A25916?style=flat" alt="Early preview">
  <img src="https://img.shields.io/badge/React-18%20%2B%2019-087EA4?logo=react&amp;logoColor=white&amp;style=flat" alt="React 18 and 19">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-29764E?style=flat" alt="MIT license"></a>
  <a href="https://patrick-w-mcmahon.github.io/dear-imreact/"><img src="https://img.shields.io/badge/examples-live-62418C?style=flat" alt="Live examples"></a>
</p>

<p align="center">
  <a href="https://patrick-w-mcmahon.github.io/dear-imreact/#docking"><img src="https://img.shields.io/badge/demo-docking-315782?style=flat" alt="Try Docking Workspace"></a>
  <a href="https://patrick-w-mcmahon.github.io/dear-imreact/#spreadsheet-viewport"><img src="https://img.shields.io/badge/demo-spreadsheet-286451?style=flat" alt="Try Spreadsheet Viewport"></a>
  <a href="https://patrick-w-mcmahon.github.io/dear-imreact/#org-chart"><img src="https://img.shields.io/badge/demo-org%20chart-62418C?style=flat" alt="Try Organization Chart"></a>
  <a href="https://patrick-w-mcmahon.github.io/dear-imreact/#glass-panel"><img src="https://img.shields.io/badge/demo-glass%20panel-3F4E85?style=flat" alt="Try Glass Panel"></a>
</p>

# Dear ImReact

Dear ImReact is a React component library for editors, admin tools, and desktop-style web apps. Use a single widget in an existing page, or combine dockable panels, trees, forms, and controls in one workspace. Your application owns the data and decides how edits are saved.

[![Widget preview: a dockable editor with an asset tree, card gallery, and light settings](assets/widget-preview.svg)](https://patrick-w-mcmahon.github.io/dear-imreact/)

**Project status:** Early preview. The [interactive catalog](https://patrick-w-mcmahon.github.io/dear-imreact/) is public, but there is no npm release yet. Component APIs may change as the library develops.

## Component catalog

Every demo pairs a working preview with the React code that runs it.

| Component | What to try |
| --- | --- |
| [Docking Workspace](https://patrick-w-mcmahon.github.io/dear-imreact/#docking) | Rearrange tabs, split a panel, resize the layout, or compare tab styles. |
| [Tree View](https://patrick-w-mcmahon.github.io/dear-imreact/#tree-view) | Explore a hierarchy by mouse or keyboard, or try a searchable tree. |
| [Collapsible Panel](https://patrick-w-mcmahon.github.io/dear-imreact/#collapsible-panel) | Hide a group of controls, then reopen it without losing its state. |
| [Editable List](https://patrick-w-mcmahon.github.io/dear-imreact/#editable-list) | Add and remove items; compare footer, attached tray, and header actions. |
| [Data Grid](https://patrick-w-mcmahon.github.io/dear-imreact/#data-grid) | Edit a cell, then save or cancel without changing other rows. |
| [Card Grid](https://patrick-w-mcmahon.github.io/dear-imreact/#card-grid) | Compare a responsive card gallery with and without quick actions. |
| [Quick Actions](https://patrick-w-mcmahon.github.io/dear-imreact/#quick-actions) | Attach an action rail to a card or other content; compare overlay and pop-out variants. |
| [Schema Form](https://patrick-w-mcmahon.github.io/dear-imreact/#schema-form) | Try a light inspector, a profile form, or audio settings with collapsible controls. |
| [Number Controls](https://patrick-w-mcmahon.github.io/dear-imreact/#number-controls) | Adjust one value with an input, a squared slider, a scrub field, or a dial. |

|| [Pan and Zoom Viewport](https://patrick-w-mcmahon.github.io/dear-imreact/#pan-zoom) | Navigate interactive diagrams, card canvases, or your own content. |
| [Color Picker](https://patrick-w-mcmahon.github.io/dear-imreact/#color-picker) | Explore a color wheel, presets, saved swatches, and configurable color formats. |
| [Countdown Display](https://patrick-w-mcmahon.github.io/dear-imreact/#countdown) | Try a timer with app-owned controls or a custom readout. |
| [Modal Dialog](https://patrick-w-mcmahon.github.io/dear-imreact/#modal) | Confirm a change or open a small form without leaving the current screen. |
| [Searchable Dropdown](https://patrick-w-mcmahon.github.io/dear-imreact/#combobox) | Filter options by typing, then commit one with the keyboard or pointer. |
| [Menu Bar](https://patrick-w-mcmahon.github.io/dear-imreact/#menu-bar) | Try traditional application dropdown menus. |
| [Ribbon](https://patrick-w-mcmahon.github.io/dear-imreact/#ribbon) | Switch tabs and use grouped tools. |
| [Context Menu](https://patrick-w-mcmahon.github.io/dear-imreact/#context-menu) | Open item-specific actions with right-click or Shift+F10. |
| [Item Picker](https://patrick-w-mcmahon.github.io/dear-imreact/#item-picker) | Open a floating picker from the current item’s display, or compare the inline variant. |
| [Window Dialogs and Taskbar](https://patrick-w-mcmahon.github.io/dear-imreact/#window-dialogs) | Launch or restore a workspace window; compare floating chrome and a native modal caption. |
| [Switch and Button Group](https://patrick-w-mcmahon.github.io/dear-imreact/#toggle-controls) | Try a switch, mutually exclusive choices, and independently selected buttons. |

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
