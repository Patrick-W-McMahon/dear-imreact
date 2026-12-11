<p align="center"><img src="assets/banner.svg" alt="Dear ImReact: reusable widgets for React"></p>
<p align="center">
  <a href="https://patrick-w-mcmahon.github.io/dear-imreact/"><img src="assets/live-demo.svg" alt="Open the live Dear ImReact demo" width="177" height="37"></a>
</p>

<p align="center">
  <img src="assets/badge-preview.svg" alt="Early preview">
  <img src="assets/badge-react.svg" alt="React 18 and 19">
  <a href="LICENSE"><img src="assets/badge-license.svg" alt="MIT license"></a>
  <a href="https://patrick-w-mcmahon.github.io/dear-imreact/"><img src="assets/badge-examples.svg" alt="Live examples"></a>
</p>

# Dear ImReact

A React widget library for building editors, admin tools, and workspaces. Start with one control or combine them in a dockable workspace. The package is an early preview.

[![Dear ImReact widget preview: docking workspace, tree, cards with quick actions, and Schema Form](assets/widget-preview.svg)](https://patrick-w-mcmahon.github.io/dear-imreact/)

### Try a widget

| Explore | What to try |
| --- | --- |
| [Docking Workspace](https://patrick-w-mcmahon.github.io/dear-imreact/#docking) | Reorder tabs, dock a panel, or resize a split. |
| [Tree View](https://patrick-w-mcmahon.github.io/dear-imreact/#tree-view) | Search a hierarchy without losing its context. |
| [Card Grid + Quick Actions](https://patrick-w-mcmahon.github.io/dear-imreact/#card-grid) | Compare a plain gallery with a hover action rail. |
| [Schema Form](https://patrick-w-mcmahon.github.io/dear-imreact/#schema-form) | Try a light inspector, profile form, or audio settings. |
| [Number Controls](https://patrick-w-mcmahon.github.io/dear-imreact/#number-controls) | Edit one value with a slider, scrub box, dial, or plain input. |


## Development

Run `npm install`, then `npm test`. No npm release is published yet.

## Contributing

Use [GitHub Issues](https://github.com/Patrick-W-McMahon/dear-imreact/issues) for bugs and suggestions. Include a small example, expected and actual behavior, and browser details. Do not post private details. See [Contributing](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md).

## Interactive demo

Run `npm run demo:build`, then open `demo-dist/index.html`. The demo runs offline. The catalog lists each widget with interactive previews and copyable React source.

## Schema Form and Number Controls

Give `SchemaForm` sections, controlled `values`, and an `onChange` callback. A number field can use the default input or request a `slider`, `scrub`, or `dial` with `control`. A custom field can render another widget, and a section's `disclosure` options opt into the built-in Collapsible Panel without resetting its fields.

`NumberInput`, `NumberSlider`, `NumberScrub`, and `NumberDial` are individually exported. Set `--di-slider-active` or `--di-slider-track` to theme the shared slider. The numeric preview shows all four bound to the same value.


## Theming

Pass a `theme` object to `Workspace` for per-instance colors, fonts, header
height, tab padding, divider size and content spacing. Use `lightTheme` as a
starting point, or override CSS custom properties from an app's own stylesheet.

```tsx
<Workspace {...props} theme={{ ...lightTheme, accent: "#9238c4", headerHeight: "40px" }} />
```

The docking model is independent of the skin. The demo switches themes without
resetting the layout.

## Tree View

TreeView renders nested nodes with stable IDs. It supports mouse, arrow keys,
Home/End, Enter or Space for selection, and type-ahead by label. Give each tree
its own accessible label. Apps can control selection and expansion or leave
them to the widget, customize icons and labels, and react to selection without
coupling the tree to a data source.

Theme tokens include background, text, hover, selected and focus colors;
font, row height, indentation, radius, icon size and spacing. The live demo
includes Midnight, Light and Terminal skins plus a compact-row toggle.

## Collapsible Panel

Use a CollapsiblePanel to hold arbitrary content such as filters, forms or
settings. The header is a keyboard-operable button; collapsing hides the body
without resetting any nested inputs. Panels can be individually controlled with
open/onOpenChange or start open or closed with defaultOpen.

Use the theme tokens for color, sizing, padding and scroll height. The header
indicator is replaceable, and a panel can be made a labeled region where useful.
The live demo lists each widget in its navigation.

In a Workspace, drag within the tab strip to reorder tabs. Set
closableTabs on the workspace to show close buttons by default, or set a panel
definition's closable flag to override that default. Delete closes a focused
closable tab. The app can restore closed tabs through its controlled layout.

## Editable List

Use `EditableList` with controlled `items`, stable `getItemId` IDs and a
`renderItem` function. `onAdd` and `onRemove` let the app decide how to change
its data. Select an item to enable removal. Add and remove are independently optional.

## Data Grid

Use `DataGrid` with rows, a stable `getRowId`, and columns that supply a label
and `getValue`. Set a column's `editor` to `text` or `number` to enable editing.
The app receives proposed values in `onCellChange` and updates its own rows.
Press Enter to save or Escape to cancel. Both widgets support style overrides
through the `--di-control-*` CSS variables.

## Cards and Quick Actions

`CardGrid` lays out `Card` content responsively. `QuickActions` wraps any content,
not just a card. Give each action an ID, accessible label, icon and `onAction`
callback; toggle actions can expose `pressed`. The rail opens on pointer hover,
keyboard focus, or with the actions button on touch. Escape dismisses it.
Use `side="start"` to attach it to the other edge. Leave room for its 36px
rail in layouts that clip overflow, or customize the `--di-rail-*` styles.

Use `variant="tabbed"` on `EditableList` for a slim, curved action tray instead
of the default bar. Choose `presentation="overlay"` on `QuickActions` for a
translucent rail that sits flush inside the host edge. The default adjacent rail
pops out beside the host. The overlay scrolls internally if needed.

Use `variant="header"` for plainly labeled Add and Remove actions in the title row.

Enable `collapsible` to show a separate chevron in any style. Use `defaultOpen`
for the initial state or `open` with `onOpenChange` to control it externally.
Collapsing preserves items and selection.

Set Workspace `theme.tabRadius` to `"0px"` for square tab corners or to a
positive radius for rounded top corners. This is visual only.

For tabbed EditableList controls, set `trayJoin="curved"` for soft shoulders
or leave the default `"square"`. Tune the curve using `--di-list-join-size`.

Set Workspace `tabShape="cut-start"` or `tabShape="cut-end"` for one diagonal
edge. Omit it for square or rounded tabs styled with `theme.tabRadius`.

Match the Quick Actions hover outline to custom hosts with
`--di-action-frame-radius`, `--di-action-frame-width` and `--di-action-frame-color`.
The contained overlay leaves the host outline uninterrupted.

Every catalog preview runs from the same JSX file shown in its copyable example.

On pointer devices, a pop-out sits beneath the rounded edge of its host. The
join follows `--di-action-frame-radius` without taking space from the icons.
