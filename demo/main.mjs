import AdaptiveSplitDemo from "./examples/adaptive-split-view.jsx";
import adaptiveSplitCode from "./examples/adaptive-split-view.jsx?source";
import Canvas2DDemo from "./examples/canvas-2d.jsx";
import canvas2DSource from "./examples/canvas-2d.jsx?source";
import Canvas3DDemo from "./examples/canvas-3d.jsx";
import canvas3DSource from "./examples/canvas-3d.jsx?source";
import DockAreaDemo from "./examples/dock-area.jsx";
import dockAreaCode from "./examples/dock-area.jsx?source";
import {catalogRelease} from "./catalog-release.mjs";
import MediaGalleryDemo,{StorefrontMediaGalleryDemo} from "./examples/media-gallery.jsx";
import mediaGallerySource from "./examples/media-gallery.jsx?source";
import VerticalBarDemo,{HorizontalBarDemo,GroupedBarDemo,StackedBarDemo,SeriesLineDemo,AreaDemo} from "./examples/basic-chart.jsx";
import seriesChartCode from "./examples/basic-chart.jsx?source";
import TelemetryDemo,{CapabilityDemo} from "./examples/telemetry.jsx";
import telemetryCode from "./examples/telemetry.jsx?source";
import AudioVisualizerDemo from "./examples/audio-visualizer.jsx";
import audioVisualizerSource from "./examples/audio-visualizer.jsx?source";
import LiveVolumeMeterDemo from "./examples/live-volume-meter.jsx";
import liveVolumeMeterSource from "./examples/live-volume-meter.jsx?source";
import VolumeMeterDemo from "./examples/volume-meter.jsx";
import volumeMeterSource from "./examples/volume-meter.jsx?source";
import BreakdownExample,{LanguageBreakdownExample} from "./examples/breakdown-bar.jsx";
import breakdownCode from "./examples/breakdown-bar.jsx?source";
import PieDemo,{DonutDemo,BubbleDemo} from "./examples/composition-charts.jsx";
import compositionChartCode from "./examples/composition-charts.jsx?source";
import CandleDemo from "./examples/candlestick-chart.jsx";
import candleCode from "./examples/candlestick-chart.jsx?source";
import React from "react";
import {createRoot} from "react-dom/client";
import Dock from "./examples/dock-default.jsx";
import dockCode from "./examples/dock-default.jsx?source";
import LightDock from "./examples/dock-light.jsx";
import lightDockCode from "./examples/dock-light.jsx?source";
import RoundDock from "./examples/dock-rounded.jsx";
import roundDockCode from "./examples/dock-rounded.jsx?source";
import SquareDock from "./examples/dock-square.jsx";
import squareDockCode from "./examples/dock-square.jsx?source";
import SoftRoundDock from "./examples/dock-soft-round.jsx";
import softRoundCode from "./examples/dock-soft-round.jsx?source";
import LeftCutDock from "./examples/dock-cut-start.jsx";
import leftCutCode from "./examples/dock-cut-start.jsx?source";
import RightCutDock from "./examples/dock-cut-end.jsx";
import rightCutCode from "./examples/dock-cut-end.jsx?source";
import Tree from "./examples/tree-default.jsx";
import treeCode from "./examples/tree-default.jsx?source";
import SearchTree from "./examples/tree-search.jsx";
import searchCode from "./examples/tree-search.jsx?source";
import TerminalTree from "./examples/tree-terminal.jsx";
import terminalCode from "./examples/tree-terminal.jsx?source";
import ClassicTree from "./examples/tree-classic.jsx";
import classicTreeCode from "./examples/tree-classic.jsx?source";
import EditableDemo from "./examples/editable-list.jsx";
import editableCode from "./examples/editable-list.jsx?source";
import TabbedList from "./examples/editable-list-tabbed.jsx";
import tabbedListCode from "./examples/editable-list-tabbed.jsx?source";
import CurvedList from "./examples/editable-list-curved.jsx";
import curvedListCode from "./examples/editable-list-curved.jsx?source";
import HeaderList from "./examples/editable-list-header.jsx";
import headerListCode from "./examples/editable-list-header.jsx?source";
import ControlledList from "./examples/editable-list-controlled.jsx";
import controlledListCode from "./examples/editable-list-controlled.jsx?source";
import EmptyList from "./examples/editable-list-empty.jsx";
import emptyListCode from "./examples/editable-list-empty.jsx?source";
import SpreadsheetExample,{FreezeSpreadsheetExample,SelectSpreadsheetExample} from "./examples/spreadsheet.jsx";
import SpreadsheetFormatting from "./examples/spreadsheet-formatting.jsx";
import formattingCode from "./examples/spreadsheet-formatting.jsx?source";
import SpreadsheetCellStyles from "./examples/spreadsheet-cell-styles.jsx";
import cellStylesCode from "./examples/spreadsheet-cell-styles.jsx?source";
import spreadsheetCode from "./examples/spreadsheet.jsx?source";
import GridDemo from "./examples/data-grid.jsx";
import gridCode from "./examples/data-grid.jsx?source";
import BasicCardGrid from "./examples/card-basic.jsx";
import basicCardCode from "./examples/card-basic.jsx?source";
import CardsDemo from "./examples/card-actions.jsx";
import cardsCode from "./examples/card-actions.jsx?source";
import StandaloneActions from "./examples/standalone-actions.jsx";
import actionsCode from "./examples/standalone-actions.jsx?source";
import LeftActions from "./examples/left-actions.jsx";
import leftActionsCode from "./examples/left-actions.jsx?source";
import RowActions from "./examples/row-actions.jsx";
import rowActionsCode from "./examples/row-actions.jsx?source";
import PopOutActions from "./examples/popout-actions.jsx";
import popOutCode from "./examples/popout-actions.jsx?source";
import Panel from "./examples/panel-default.jsx";
import panelCode from "./examples/panel-default.jsx?source";
import LightPanel from "./examples/panel-light.jsx";
import lightPanelCode from "./examples/panel-light.jsx?source";

const h=React.createElement;
import SchemaDemo from "./examples/schema-form.jsx";
import schemaCode from "./examples/schema-form.jsx?source";
import NumbersDemo from "./examples/number-controls.jsx";
import numbersCode from "./examples/number-controls.jsx?source";

import ProfileForm from "./examples/schema-profile.jsx";
import profileFormCode from "./examples/schema-profile.jsx?source";
import AudioForm from "./examples/schema-audio.jsx";
import audioFormCode from "./examples/schema-audio.jsx?source";

import GlassPanelDemo from "./examples/glass-panel.jsx";
import glassPanelCode from "./examples/glass-panel.jsx?source";
import OrgChartDemo from "./examples/org-chart.jsx";
import orgChartCode from "./examples/org-chart.jsx?source";
import SystemMapDemo from "./examples/system-map.jsx";
import systemMapCode from "./examples/system-map.jsx?source";
import FlowView from "./examples/viewport-diagram.jsx";
import flowCode from "./examples/viewport-diagram.jsx?source";
import CardView from "./examples/viewport-cards.jsx";
import cardViewCode from "./examples/viewport-cards.jsx?source";
import CountdownTimer from "./examples/countdown-timer.jsx";
import timerCode from "./examples/countdown-timer.jsx?source";
import CountdownReadout from "./examples/countdown-readout.jsx";
import readoutCode from "./examples/countdown-readout.jsx?source";

import ColorPickerDemo from "./examples/color-picker.jsx";
import colorPickerCode from "./examples/color-picker.jsx?source";
import ColorFormDemo from "./examples/color-form.jsx";
import colorFormCode from "./examples/color-form.jsx?source";

import HeaderDock from "./examples/dock-header-actions.jsx";
import headerDockCode from "./examples/dock-header-actions.jsx?source";
import HostedDock from "./examples/dock-hosted-panels.jsx";
import hostedDockCode from "./examples/dock-hosted-panels.jsx?source";
import FloatDock from "./examples/dock-floating.jsx";
import floatDockCode from "./examples/dock-floating.jsx?source";
import LockDock from "./examples/dock-position-lock.jsx";
import lockDockCode from "./examples/dock-position-lock.jsx?source";
import ComplexDock from "./examples/dock-complex.jsx";
import complexDockCode from "./examples/dock-complex.jsx?source";

import CommandPaletteDemo,{WidgetPaletteDemo} from "./examples/searchable-palette.jsx";
import paletteCode from "./examples/searchable-palette.jsx?source";
import FilePickerDemo from "./examples/file-picker.jsx";
import filePickerCode from "./examples/file-picker.jsx?source";
import ConfirmModal from "./examples/modal-confirm.jsx";
import confirmModalCode from "./examples/modal-confirm.jsx?source";
import SettingsModal from "./examples/modal-settings.jsx";
import settingsModalCode from "./examples/modal-settings.jsx?source";

import ComboboxDemo from "./examples/combobox.jsx";
import comboboxCode from "./examples/combobox.jsx?source";
import ComboboxFormDemo from "./examples/combobox-form.jsx";
import comboboxFormCode from "./examples/combobox-form.jsx?source";

import ContextMenuDemo from "./examples/context-menu.jsx";
import contextMenuCode from "./examples/context-menu.jsx?source";
import MenuBarDemo from "./examples/menu-bar.jsx";
import menuBarCode from "./examples/menu-bar.jsx?source";
import RibbonDemo from "./examples/ribbon.jsx";
import ribbonCode from "./examples/ribbon.jsx?source";
import RibbonMixedDemo from "./examples/ribbon-mixed.jsx";
import ribbonMixedCode from "./examples/ribbon-mixed.jsx?source";
import RibbonResponsiveDemo from "./examples/ribbon-responsive.jsx";
import ribbonResponsiveCode from "./examples/ribbon-responsive.jsx?source";

import ItemPickerHostDemo from "./examples/item-picker-host.jsx";
import itemPickerHostCode from "./examples/item-picker-host.jsx?source";
import ItemPickerDemo from "./examples/item-picker.jsx";
import itemPickerCode from "./examples/item-picker.jsx?source";
import MediaItemPickerDemo from "./examples/media-item-picker.jsx";
import mediaItemPickerSource from "./examples/media-item-picker.jsx?source";
import AnimatedBackgroundPickerDemo from "./examples/animated-background-picker.jsx";
import animatedBackgroundPickerSource from "./examples/animated-background-picker.jsx?source";
import BackgroundPickerDemo from "./examples/background-picker.jsx";
import backgroundPickerCode from "./examples/background-picker.jsx?source";
import WindowChromeDemo,{CaptionDemo} from "./examples/window-chrome.jsx";
import WindowTaskbarDemo from "./examples/window-taskbar.jsx";
import windowTaskbarCode from "./examples/window-taskbar.jsx?source";
import windowCode from "./examples/window-chrome.jsx?source";
import ToggleDemo from "./examples/toggle-controls.jsx";
import toggleCode from "./examples/toggle-controls.jsx?source";
import SplitButtonDemo from "./examples/split-button.jsx";
import splitButtonCode from "./examples/split-button.jsx?source";
import BreadcrumbsDemo,{ExplorerBreadcrumbsDemo} from "./examples/breadcrumbs.jsx";
import breadcrumbsCode from "./examples/breadcrumbs.jsx?source";
import SceneInspector from "./examples/tree-schema-inspector.jsx";
import sceneInspectorCode from "./examples/tree-schema-inspector.jsx?source";
import TimerList from "./examples/countdown-list.jsx";
import timerListCode from "./examples/countdown-list.jsx?source";
import ResponsiveNavigationDemo from "./examples/responsive-navigation.jsx";
import responsiveNavigationCode from "./examples/responsive-navigation.jsx?source";
import PaginationDemo from "./examples/pagination.jsx";
import paginationCode from "./examples/pagination.jsx?source";
import AsyncToastDemo from "./examples/async-toast.jsx";
import asyncToastCode from "./examples/async-toast.jsx?source";
import ToastDemo from "./examples/toast-demo.jsx";
import toastCode from "./examples/toast-demo.jsx?source";
import ToastRichDemo,{ToastProgressDemo} from "./examples/toast-rich-demo.jsx";
import toastRichCode from "./examples/toast-rich-demo.jsx?source";

import DiagramCanvasDemo from "./examples/diagram-canvas.jsx";
import diagramCanvasSource from "./examples/diagram-canvas.jsx?source";
import NodeGraphDemo from "./examples/node-graph-editor.jsx";
import nodeGraphSource from "./examples/node-graph-editor.jsx?source";
import {CodeView,CollapsiblePanel,TreeView} from "dear-imreact";
import MarkdownViewerDemo from "./examples/markdown-viewer.jsx";
import markdownViewerSource from "./examples/markdown-viewer.jsx?source";
import CodeViewDemo from "./examples/code-view.jsx";
import codeViewSource from "./examples/code-view.jsx?source";

import BeforeAfterDemo from "./examples/before-after.jsx";
import beforeAfterCode from "./examples/before-after.jsx?source";

import FilterBarDemo from "./examples/filter-bar.jsx";
import filterBarSource from "./examples/filter-bar.jsx?source";

const widgets=[
 {id:"before-after-viewer",name:"Before / After Viewer",tag:"Controls",symbol:"◧",summary:"Compare two layers in one frame with a draggable divider and keyboard controls.",examples:[["Compare color treatments","Reveal the original or a warm edit of the same landscape.",BeforeAfterDemo,beforeAfterCode]]},
 {id:"adaptive-split-view",name:"Adaptive Split View",tag:"Layout",symbol:"▥",summary:"Keep two panes side by side on wide layouts and switch between them on phones.",examples:[["Tasks and draft","Resize and switch panes while preserving unsaved input.",AdaptiveSplitDemo,adaptiveSplitCode]]},
 {id:"canvas-2d",name:"Canvas2D",tag:"Media",symbol:"◈",summary:"Draw layered sprites from a host-owned atlas with optional animation and hit testing.",examples:[["Atlas sprites","Move or select a sprite using the preview or regular buttons. Pause the animation to inspect the atlas frame.",Canvas2DDemo,canvas2DSource]]},
 {id:"canvas-3d",name:"Canvas3D",tag:"Controls",symbol:"◇",summary:"An embeddable 3D viewer with optional playback controls and a host control API.",examples:[["Live avatar viewer","Try the Talking Skull, Expressive Robot, Fox, and Darkness Shibu.",Canvas3DDemo,canvas3DSource]]},
 {id:"media-gallery",name:"Media Gallery",tag:"Controls",symbol:"▧",summary:"Browse images and video with a large preview and scrolling thumbnails.",examples:[["Landscape previews","Explore illustrated field studies with a scene inspector that follows the selected image or video. Use the arrows or thumbnail strip to browse.",MediaGalleryDemo,mediaGallerySource],["Storefront layout","A flush package preview with thumbnails directly below. Media labels and position announcements remain available to assistive technology.",StorefrontMediaGalleryDemo,mediaGallerySource]]},
 {id:"markdown-viewer",name:"Markdown Viewer",tag:"Data",symbol:"M",summary:"Preview help or generated Markdown as safe, readable content with copyable code.",examples:[["Live Markdown preview","Edit the text, try a safe link, or copy the fenced command.",MarkdownViewerDemo,markdownViewerSource]]},
 {id:"code-view",name:"Code View",tag:"Controls",symbol:"<>",summary:"Display or edit code as text, with a themed Copy control.",examples:[["View and edit code","Switch modes, edit the sample, or copy the current draft. The example never runs the text.",CodeViewDemo,codeViewSource]]},
 {id:"item-picker",name:"Item Picker",tag:"Controls",symbol:"+",summary:"Show the current choice on a large button, then choose from a floating picker with search and keyboard navigation.",examples:[["Plain DOM host","Mount a picker into an existing element with theme, layout and menu previews. Turn it off to restore the host fallback.",ItemPickerHostDemo,itemPickerHostCode],["Palette choices","Open the palette picker. Use arrows to preview, Enter to choose, or Escape to keep the current palette.",ItemPickerDemo,itemPickerCode],["Background choices","Choose an animated gradient, an illustration, or a pattern. The large preview respects reduced-motion settings.",BackgroundPickerDemo,backgroundPickerCode],
    ["Avatar and Background","Preview committed artwork or sample video, and try mock browse and upload actions. Candidate thumbnails stay still.",MediaItemPickerDemo,mediaItemPickerSource],
    ["Animated Background Picker","A large live selection opens a grid of animated previews. Choose None to clear the animation.",AnimatedBackgroundPickerDemo,animatedBackgroundPickerSource]]},
 {id:"searchable-palette",name:"Searchable Palette",tag:"Controls",symbol:"⌕",summary:"Find actions or objects in an accessible grouped list, with the host deciding what selection does.",examples:[
    ["Find a command","Try ‘jump’, then press Enter. Empty and disabled options never run an action.",CommandPaletteDemo,paletteCode],
    ["Find a widget","Search ‘trend’ or ‘data chart’. Only the synthetic host receives the selected ID.",WidgetPaletteDemo,paletteCode]]},
 {id:"window-dialogs",name:"Window Dialogs",tag:"Overlay",symbol:"▣",
  summary:"Compare native modal dialogs with nonmodal window chrome. They can share a title-bar style, but only the modal moves focus into the dialog and blocks the page behind it.",
  groups:[
   {id:"native-modal-dialogs",title:"Native modal dialogs",summary:"Compare a compact confirmation, a settings form, and an optional window-caption style.",examples:[
    ["Confirm a change","The safe action has initial focus. Escape closes without changing the preview.",ConfirmModal,confirmModalCode],
    ["Pick a file or Save As","Browse synthetic folders, filter by extension and validate a save name. The host owns storage.",FilePickerDemo,filePickerCode],
    ["Settings window","Put a Schema Form in the dialog and close it without losing your values.",SettingsModal,settingsModalCode],
    ["Native modal caption","Try optional maximize and restore. The caption changes the style, not the modal’s behavior.",CaptionDemo,windowCode]]},
   {id:"floating-windows",title:"Floating windows",summary:"Leave the rest of the page usable. The app owns window visibility and can keep minimized windows in a taskbar.",examples:[
    ["Floating title bar","Minimize, maximize, or close; the demo owns window state.",WindowChromeDemo,windowCode],
    ["Taskbar windows","Launch Notes and Counter, then minimize, restore or close them without losing their app state.",WindowTaskbarDemo,windowTaskbarCode]]}
  ]},
 {id:"filter-bar",name:"Filter Bar",tag:"Controls",symbol:"≡",summary:"Group dependent filters and announce how many rows match.",examples:[["Filter a list of assignments","Pick a workspace to narrow the project options, then refine by status. The example owns its filters and result count.",FilterBarDemo,filterBarSource]]},
 {id:"toggle-controls",name:"Switch and Button Group",tag:"Controls",symbol:"↔",summary:"Toggle a setting, choose one mode, or independently enable several overlays.",examples:[["View controls","Compare immediate and sliding switches, then use arrows to skip the unavailable split layout.",ToggleDemo,toggleCode],["Split button","A primary action and a separate menu trigger.",SplitButtonDemo,splitButtonCode]]},
 {id:"toast",name:"Toast Notifications",tag:"Feedback",symbol:"!",summary:"Display a timed or sticky announcement in one of six controlled positions.",examples:[["Notifications and positions","Place a notification in a corner, then dismiss it or wait for the timed one.",ToastDemo,toastCode],["Rich message and icon","Show a longer, scrollable message with a custom icon and a concise announcement.",ToastRichDemo,toastRichCode],["Countdown bar variants","Compare solid, segmented, and numeric countdowns. Hover or focus the toast to pause it.",ToastProgressDemo,toastRichCode],["Async preview action","Run a local preview simulation. The first run fails; retry to see the progress and success states.",AsyncToastDemo,asyncToastCode]]},

 {id:"menu-bar",name:"Menu Bar",tag:"Commands",symbol:"≡",
  summary:"Organize app commands into traditional dropdown menus.",
  examples:[["Editor menu bar","Open a menu and run a command with the mouse or keyboard.",MenuBarDemo,menuBarCode]]},
 {id:"ribbon",name:"Ribbon",tag:"Commands",symbol:"▤",
  summary:"Present grouped tools under tabs in an app-wide ribbon.",
  examples:[["Tabbed ribbon","Switch tabs and try the command groups.",RibbonDemo,ribbonCode],["Studio ribbon: mixed grids","Try the File menu, full-height primary tools, and two- and three-row groups.",RibbonMixedDemo,ribbonMixedCode],["Responsive More menu","Shrink or expand the command rail to move whole groups into More.",RibbonResponsiveDemo,ribbonResponsiveCode]]},
 {id:"context-menu",name:"Context Menu",tag:"Commands",symbol:"⋯",
  summary:"Attach commands to any surface with a right-click or keyboard gesture.",
  examples:[["Item actions","Right-click the item, or focus it and press Shift+F10.",ContextMenuDemo,contextMenuCode]]},
 {id:"combobox",name:"Searchable Dropdown",tag:"Controls",symbol:"v",
  summary:"Search and select an option with the keyboard or pointer.",
  examples:[["Drink selector","Type to filter the choices. Arrow keys skip the unavailable flavor.",ComboboxDemo,comboboxCode],["Delivery form","Use a searchable city field in a Schema Form.",ComboboxFormDemo,comboboxFormCode]]},
 {id:"color-picker",name:"Color Picker",tag:"Controls",symbol:"#",
  summary:"Choose colors with a square swatch, color wheel, presets and optional saved colors.",
  examples:[["Accent swatch","Try the wheel, keyboard sliders, a preset, or hex, RGB, and HSL entry.",ColorPickerDemo,colorPickerCode],["Theme form","Use the same picker inside Schema Form with only HSL and HEX enabled.",ColorFormDemo,colorFormCode]]},
 {id:"glass-panel",name:"Glass Panel",tag:"Layout",symbol:"G",summary:"An optional translucent surface with an opaque fallback and a semantic heading.",examples:[["Translucent panel","Switch between light and dark, compare the solid fallback, and test the normal child actions.",GlassPanelDemo,glassPanelCode]]},
 {id:"org-chart",name:"Organization Chart",tag:"Layout",symbol:"O",summary:"Display managers and reports as a vertical, zoomable reporting tree.",examples:[["Corporate reporting chart","Select someone, collapse a branch, zoom or pan, and try the optional team badges.",OrgChartDemo,orgChartCode]]},
 {id:"basic-charts",name:"Charts",tag:"Data",symbol:"↗",summary:"Compare values, trends, shares of a total, and relationships. Each chart has keyboard inspection and a data table.",examples:[["Vertical bar chart","Compare individual values against zero.",VerticalBarDemo,seriesChartCode],["Horizontal bar chart","Read longer category labels and compare two departments.",HorizontalBarDemo,seriesChartCode],["Grouped bar chart","Compare series side by side within each category.",GroupedBarDemo,seriesChartCode],["Stacked bar chart","Combine parts in one bar, with positive and negative values stacked separately.",StackedBarDemo,seriesChartCode],["Line chart","Compare two continuous weekly trends.",SeriesLineDemo,seriesChartCode],["Area chart","Fill the distance between the line and zero across the whole sample.",AreaDemo,seriesChartCode],["Pie chart","Compare categories as wedges of a whole.",PieDemo,compositionChartCode],["Donut chart","Read the selected share in the cut-out center.",DonutDemo,compositionChartCode],["Bubble chart","Compare horizontal and vertical values, with circle area representing a third measure.",BubbleDemo,compositionChartCode],["Candlestick chart","Read open, high, low, and close with gaps for unavailable or invalid sessions.",CandleDemo,candleCode],["Package size and contents","Compare package sizes, or switch to an empty measurement. The legend keeps all part names and values.",BreakdownExample,breakdownCode],["Repository languages","Compare example language percentages. The application supplies the measured values and colors.",LanguageBreakdownExample,breakdownCode]]},
 {id:"telemetry",name:"Telemetry and Capabilities",tag:"Data",symbol:"~",summary:"Display readings and capabilities without inventing unavailable data.",examples:[["Telemetry gauges","Compare four layouts and unavailable readings.",TelemetryDemo,telemetryCode],["Model capability card","Separate verified support from unknown features.",CapabilityDemo,telemetryCode]]},
 {id:"audio-visualizer",name:"Audio Visualizer",tag:"Data",symbol:"~",summary:"Draw waveform or frequency data from any source. Includes retro styles and Voice Pulse.",examples:[["Visualization styles","Compare fifteen styles on the same silent, simulated input.",AudioVisualizerDemo,audioVisualizerSource]]},
 {id:"volume-meter",name:"Volume Meter",tag:"Data",symbol:"~",summary:"Display an existing normalized volume level as an analog needle, bar, or segmented meter. The widget never requests audio.",examples:[["Meter styles","Compare eight styles. Drag either Color Meter directly or use the sample slider. No microphone or audio capture.",VolumeMeterDemo,volumeMeterSource],["Live event feed","Show levels from an existing event. The reading clears when the feed stops or the context changes.",LiveVolumeMeterDemo,liveVolumeMeterSource]]},
 {id:"diagram-canvas",name:"Diagram Canvas",tag:"Layout",symbol:"⇢",summary:"Arrange controlled nodes and inspect directed connections.",examples:[["Avatar states","Drag Idle, Walk or Run, or focus a state and nudge it with the arrow keys.",DiagramCanvasDemo,diagramCanvasSource]]},
 {id:"node-graph-editor",name:"Node Graph Editor",tag:"Layout",symbol:"⇄",summary:"Edit a controlled typed graph with dedicated input/output sockets, resizable nodes and explicit connection proposals.",examples:[["Typed signal graph","Drag a node header or any corner. Connect a number output to a number input; try the text input for a rejection. Shift-connect to replace a single occupied input, or disconnect an edge in Connections.",NodeGraphDemo,nodeGraphSource]]},
 {id:"relationship-graph",name:"Relationship Graph",tag:"Layout",symbol:"↳",
  summary:"Show a bounded single-parent system map with selectable nodes and a controllable viewport.",
  examples:[["System map","Select a node with click or Enter, drag to pan, or use Zoom in. Try light canvas and alternate column labels.",SystemMapDemo,systemMapCode]]},
 {id:"pan-zoom",name:"Pan and Zoom Viewport",tag:"Layout",symbol:"+" ,
  summary:"Pan and zoom any React content without coupling the surface to the app's model.",
  examples:[["Signal routing","Drag the empty canvas to pan, use the wheel to zoom, or select a node.",FlowView,flowCode],["Storyboard","Navigate a responsive card canvas with transform state controlled by the app.",CardView,cardViewCode]]},
 {id:"countdown",name:"Countdown Display",tag:"Time",symbol:"#",
  summary:"Display time from a caller-owned value or use the optional deadline hook.",
  examples:[["Session timer","Start, pause, and reset a short timer. The buttons belong to the app.",CountdownTimer,timerCode],["Timer list","Start, pause, or reset three independent deadlines. The app owns the list and each timer state.",TimerList,timerListCode],["Queue readout","A standalone readout with a custom format and a different finished state.",CountdownReadout,readoutCode]]},
 {id:"schema-form",name:"Schema Form",tag:"Data entry",symbol:"#",
  summary:"Render a form from field definitions and choose controls without changing the value type.",
  examples:[["Light settings","Open Advanced properties to find the scrub field and dial. Tags uses the existing Editable List.",SchemaDemo,schemaCode],["Profile form","Edit a profile and submit the values through a regular form.",ProfileForm,profileFormCode],["Audio settings","Control the advanced group from outside and lock the fields without losing their values.",AudioForm,audioFormCode]]},
 {id:"number-controls",name:"Number Controls",tag:"Controls",symbol:"+",
  summary:"Use a number input, slider, scrub field, or dial directly in any React view.",
  examples:[["Shared value","Try any of the four controls and watch the others update.",NumbersDemo,numbersCode]]},
 {id:"docking",name:"Docking Workspace",tag:"Layout",symbol:"▥",
  summary:"Arrange editor panels with tab groups, docking previews and resizable splits.",
  examples:[["Editor workspace","Drag a tab before or after another; Preview is closable, while Editor stays. Reset brings the original tabs back.",Dock,dockCode],["Position lock","Drag a tab away from the strip to float it, then drag its title bar onto a strip to dock it again. Lock the layout to keep panels in place.",LockDock,lockDockCode],["Production workspace","A library, tabbed canvas, inspector, and bottom panels. Edit the artwork, rearrange panels, or try the compact layout.",ComplexDock,complexDockCode],["Light inspector","Reorder six tabs across two groups. Tools and Inspector stay open; the others can close. Reset brings them back.",LightDock,lightDockCode],["Floating panels","Drag a tab into open space to float it, or focus the tab and press Alt+Shift+F. Drag the floating title bar to a panel edge to split, or onto a tab strip to join.",FloatDock,floatDockCode],["Panel header actions","Each active panel can show its own controls. Switch tabs, float a panel, or lock the layout.",HeaderDock,headerDockCode],["Hosted panels","Existing controls move into docked panels and return to their original place when the workspace is removed.",HostedDock,hostedDockCode],["Rounded tabs","Rounded top corners, set with tabRadius: 10px.",RoundDock,roundDockCode],["Square tabs","The same workspace with square corners, set with tabRadius: 0px.",SquareDock,squareDockCode],["Soft-rounded tabs","A larger 16px radius softens the same top corners.",SoftRoundDock,softRoundCode],["Left-cut tabs","The leading edge is diagonal and the trailing edge stays square.",LeftCutDock,leftCutCode],["Right-cut tabs","The trailing edge is diagonal, with room for the close button.",RightCutDock,rightCutCode]]},
 {id:"dock-area",name:"DockArea",tag:"Layout",symbol:"D",summary:"An optional docking API with a separate saved-layout format.",examples:[["DockArea layout","Drag a tab into a panel body away from the guides to float it. Drop on a guide or tab strip to dock it.",DockAreaDemo,dockAreaCode]]},
 {id:"breadcrumbs",name:"Breadcrumbs",tag:"Navigation",symbol:"›",summary:"Show an ordered path with native links and a keyboard-friendly overflow disclosure.",examples:[["Responsive path","Change the visible slots; open the ellipsis to reach every hidden ancestor. The current page stays visible.",BreadcrumbsDemo,breadcrumbsCode],["Explorer path editing","Choose a folder or edit the full path. Enter submits it to the demo; Escape cancels.",ExplorerBreadcrumbsDemo,breadcrumbsCode]]},
 {id:"responsive-navigation",name:"Responsive Navigation",tag:"Navigation",symbol:"N",summary:"One menu as a desktop sidebar, tablet rail, or phone overlay.",examples:[["Studio shell","Change the preview width and switch sections; the scratch note survives.",ResponsiveNavigationDemo,responsiveNavigationCode]]},
 {id:"pagination",name:"Pagination",tag:"Navigation",symbol:"#",summary:"Numbered page navigation with automatic ellipses and host-owned page changes.",examples:[["Results pages","Try a few pages or a hundred; the host receives a page request and updates the demo.",PaginationDemo,paginationCode]]},
 {id:"tree-view",name:"Tree View",tag:"Navigation",symbol:"⌘",
  summary:"Explore nested content with mouse controls, arrow keys and type-ahead.",
  examples:[["Documentation tree","Expand API reference, then select a child to update the label.",Tree,treeCode],["Scene property inspector","Select the camera or a light, edit its properties, then switch objects. The app owns the tree data and writes edits back.",SceneInspector,sceneInspectorCode],["Searchable tree","Filter by name. Matching branches open automatically, and clearing the search restores your prior expansion.",SearchTree,searchCode],["Terminal folders","Compact rows, a green palette, and alternate icons.",TerminalTree,terminalCode],["Classic folders","Old-school branch connectors and square toggles, shown in dark and light themes.",ClassicTree,classicTreeCode]]},
 {id:"editable-list",name:"Editable List",tag:"Data entry",symbol:"+",
  summary:"A small list with a selected item and separate add/remove actions.",
  examples:[["Project checklist","Select a task to enable Remove, or add a new task with +.",EditableDemo,editableCode],["Tabbed controls","The plus and minus buttons share a slim tray attached to the lower edge.",TabbedList,tabbedListCode],["Tabbed controls with a curved join","The same tray with soft shoulders where it meets the list. The center seam stays straight.",CurvedList,curvedListCode],["Collapsible list with buttons","Click the header to collapse. The labeled Add and Remove buttons stay independent.",HeaderList,headerListCode],["Collapsible list without action buttons","The header and the external control open the same list; the app shows the selected ID.",ControlledList,controlledListCode],["Add-only empty state","Try a custom empty message and an Add action without Remove.",EmptyList,emptyListCode]]},
 {id:"spreadsheet-viewport",name:"Spreadsheet Viewport",tag:"Data entry",symbol:"▦",
  summary:"An Excel-style, virtualized sheet with coordinate headers, frozen panes and range selection.",
  examples:[["Synthetic sales worksheet","1,200 generated rows. Scroll to see the frozen first row and column, or select a range and edit a cell.",SpreadsheetExample,spreadsheetCode],
    ["Frozen panes","Toggle the first data row and first data column independently, then scroll both axes to see what remains pinned.",FreezeSpreadsheetExample,spreadsheetCode],
    ["Selecting areas","Use the headers for whole-row, whole-column and whole-sheet selection, or drag across cells. The range reports logical addresses.",SelectSpreadsheetExample,spreadsheetCode],
    ["Formatting cells","Compare cell fills, font colors, a total border, currency, percentages and dates against the underlying values.",SpreadsheetFormatting,formattingCode],
    ["Cell styles","Try colored fills, solid, dashed and double borders, and different fonts on individual cells.",SpreadsheetCellStyles,cellStylesCode]]},
 {id:"data-grid",name:"Data Grid",tag:"Data entry",symbol:"#",
  summary:"An accessible table with inline editors for selected columns.",
  examples:[["Studio inventory","Edit an asset name or quantity. Save commits the value; Cancel leaves it unchanged.",GridDemo,gridCode]]},
 {id:"card-grid",name:"Card Grid",tag:"Layout",symbol:"▦",summary:"Responsive cards with optional side actions.",examples:[["Plain card grid","A responsive grid of cards with no menus or actions.",BasicCardGrid,basicCardCode],["Card grid with quick actions","Hover over a card to reveal a translucent rail overlapping its right edge. On touch, use the actions button.",CardsDemo,cardsCode]]},
 {id:"quick-actions",name:"Quick Actions",tag:"Controls",symbol:"⋯",summary:"Attach a slim action rail to a card or any other content.",examples:[["Actions on plain content","Hover the blue panel to show a translucent strip over its right edge. This example does not use Card.",StandaloneActions,actionsCode],["Left-edge overlay","Pin the preview or refresh it with a translucent rail attached to its left side.",LeftActions,leftActionsCode],["Compact row actions","Toggle muting and compare the unavailable Archive action.",RowActions,rowActionsCode],["Pop-out actions","The rail tucks under the rounded edge, with the actions outside the panel.",PopOutActions,popOutCode]]},
 {id:"collapsible-panel",name:"Collapsible Panel",tag:"Disclosure",symbol:"▤",
  summary:"Show or hide a group of controls without resetting what’s inside.",
  examples:[["Display options","Change an option, close the group and reopen it.",Panel,panelCode],["Controlled light panel","Use either the header or the external button. Both update the same state.",LightPanel,lightPanelCode]]}
];
const alphabetical=(a,b)=>a.localeCompare(b,"en",{sensitivity:"base"});
const sidebarCategoryOverrides={
 "audio-visualizer":"Media","before-after-viewer":"Media","canvas-3d":"Media","media-gallery":"Media","volume-meter":"Media",
 "code-view":"Data","org-chart":"Data","relationship-graph":"Data",
};
const sidebarCategoryByTag={
 Commands:"Controls",Controls:"Controls","Data entry":"Data",Data:"Data",
 Feedback:"Feedback & Time",Time:"Feedback & Time",
 Disclosure:"Layout & Navigation",Layout:"Layout & Navigation",Navigation:"Layout & Navigation",Overlay:"Layout & Navigation",
};
const sidebarGroups=[...widgets.reduce((groups,widget)=>{
 const category=sidebarCategoryOverrides[widget.id]??sidebarCategoryByTag[widget.tag]??widget.tag;
 if(!groups.has(category))groups.set(category,[]);
 groups.get(category).push(widget);
 return groups;
},new Map())].sort(([a],[b])=>alphabetical(a,b))
 .map(([category,items])=>[category,items.sort((a,b)=>alphabetical(a.name,b.name))]);
const catalogTreeNodes=sidebarGroups.map(([category, items],index)=>({
 id:"category-"+index,label:category,children:items.map(item=>({
  id:item.id,label:item.name,data:{href:"#"+item.id,symbol:item.symbol,category:"category-"+index},
 })),
}));
const catalogCategory=new Map(catalogTreeNodes.flatMap(group=>group.children.map(node=>[node.id,group.id])));
function CatalogSidebarTree({activeId}){
 const activeCategory=catalogCategory.get(activeId);
 const [expanded,setExpanded]=React.useState(()=>activeCategory?[activeCategory]:[]);
 React.useEffect(()=>{
  if(activeCategory)setExpanded(current=>current.includes(activeCategory)?current:[...current,activeCategory]);
 },[activeId,activeCategory]);
 return h(TreeView,{nodes:catalogTreeNodes,label:"Catalog widget tree",className:"catalog-tree",
  selectedId:activeId,expandedIds:expanded,onExpandedChange:setExpanded,showGuides:true,
  getHref:node=>node.data?.href,
  renderIcon:node=>node.data?.symbol??"▱",
  onSelect:node=>{if(!node.children?.length)return;
   setExpanded(current=>current.includes(node.id)?current.filter(id=>id!==node.id):[...current,node.id]);
  },
 });
}
const windowDialogAliases = {"modal":"native-modal-dialogs","window-chrome":"floating-windows"};
function getRoute(){
 const hash=window.location.hash.slice(1);
 const id=Object.hasOwn(windowDialogAliases,hash)?"window-dialogs":hash;
 return widgets.find(widget=>widget.id===id)??widgets.find(widget=>widget.id==="docking");
}
function Example({item,index,catalogTheme}){
 const [title,description,Preview,source]=item;

 const [themeOverride,setThemeOverride]=React.useState(null);
 const theme=themeOverride??catalogTheme;

 return h("article",{className:"example","aria-labelledby":"example-"+index},
  h("div",{className:"example-head"},h("h2",{id:"example-"+index},title),h("p",null,description)),
  h("div",{className:"example-body"},
   h("section",{className:"preview","data-preview-theme":theme,"aria-label":title+" live preview"},
    h("div",{className:"preview-heading"},
     h("div",{className:"example-label"},h("span",{className:"live-dot","aria-hidden":"true"}),"Live preview"),
     h("div",{className:"preview-theme-switch",role:"group","aria-label":title+" preview theme"},
      ...[["light","Light"],["dark","Dark"]].map(([value,label])=>
       h("button",{key:value,type:"button","aria-pressed":theme===value,onClick:()=>setThemeOverride(value)},label)))),
    h("div",{className:"preview-content"},h(Preview))),
   h("section",{className:"code catalog-source","data-preview-theme":theme,"aria-label":title+" source code"},
    h(CollapsiblePanel,{title:"React example",defaultOpen:false,headingLevel:3,className:"catalog-source-panel"},
     h(CodeView,{value:source,label:"Source for "+title,language:"JSX"}))
   )));
}
function useCatalogUpdate(){
 const [release,setRelease]=React.useState(null);
 React.useEffect(()=>{
   if(!/^https?:$/.test(window.location.protocol))return;
   const current=catalogRelease(document,window.location.href);
   if(!current)return;
   const abort=new AbortController();
   let pending=false,lastCheck=0;
   const check=async()=>{
    if(document.visibilityState!=="visible"||pending||Date.now()-lastCheck<1000)return;
    lastCheck=Date.now();pending=true;
    try{
     const url=new URL(".",window.location.href);
     url.searchParams.set("catalog-check",String(lastCheck));
     const response=await fetch(url,{cache:"no-store",redirect:"error",signal:abort.signal});
     if(!response.ok)return;
     const next=catalogRelease(new DOMParser().parseFromString(await response.text(),"text/html"),url.href);
     if(next&&next!==current&&!abort.signal.aborted)setRelease(next);
    }catch{/* Offline and blocked checks leave the current demo alone. */}
    finally{pending=false;}
   };
   const restore=e=>{if(e.persisted)void check();};
   document.addEventListener("visibilitychange",check);
   window.addEventListener("hashchange",check);
   window.addEventListener("pageshow",restore);
   return ()=>{
    abort.abort();
    document.removeEventListener("visibilitychange",check);
    window.removeEventListener("hashchange",check);
    window.removeEventListener("pageshow",restore);
   };
 },[]);
 return release;
}
function CatalogUpdate({release}){
 return h("div",{className:"catalog-update",hidden:!release},
  h("span",{role:"status"},release?"Catalog update available. Reloading resets demo changes.":""),
  release?h("button",{type:"button",onClick:()=>{
   const url=new URL(window.location.href);
   url.searchParams.set("catalog-update",release);
   window.location.replace(url.href);
  }},"Reload catalog"):null);
}
function App(){
 const [widget,setWidget]=React.useState(getRoute);
 const update=useCatalogUpdate();
 const [dark,setDark]=React.useState(()=>{
  try {return localStorage.getItem("dear-imreact-catalog-theme")==="dark";}
  catch {return false;}
 });
 React.useLayoutEffect(()=>{
  const theme=dark?"dark":"light";
  document.documentElement.dataset.catalogTheme=theme;
  try {localStorage.setItem("dear-imreact-catalog-theme",theme);} catch {}
 },[dark]);
 const heading=React.useRef(null),catalogNav=React.useRef(null);
 React.useLayoutEffect(()=>{
   const nav=catalogNav.current,active=nav?.querySelector('[aria-current="page"]');if(!nav||!active)return;
   const bounds=nav.getBoundingClientRect(),a=active.getBoundingClientRect();
   if(a.bottom>bounds.bottom)nav.scrollTop+=a.bottom-bounds.bottom;
   else if(a.top<bounds.top)nav.scrollTop+=a.top-bounds.top;
 },[widget]);
 React.useEffect(()=>{
  let frame;
  function route(initial=false){
   setWidget(getRoute());
   cancelAnimationFrame(frame);
   if(!initial)window.scrollTo(0,0);
   const hash=window.location.hash.slice(1);
   const group=Object.hasOwn(windowDialogAliases,hash)?windowDialogAliases[hash]:null;
   if(group||!initial)frame=requestAnimationFrame(()=>{
    const target=group?document.getElementById(group):heading.current;
    if(group)target?.scrollIntoView({block:"start"});
    if(!initial)target?.focus({preventScroll:true});
   });
  }
  const change=()=>route();
  route(true);
  window.addEventListener("hashchange",change);
  return ()=>{cancelAnimationFrame(frame);window.removeEventListener("hashchange",change);};
 },[]);
 return h(React.Fragment,null,
  h("a",{className:"skip",href:"#component-heading",onClick:e=>{e.preventDefault();heading.current?.focus();}},"Skip to component"),
  h("aside",{className:"catalog-sidebar"},
   h("div",{className:"catalog-sidebar-head"},
    h("div",{className:"brand"},h("span",{className:"brand-mark","aria-hidden":"true"},"DI"),h("div",null,h("strong",null,"Dear ImReact"),h("span",null,"Component catalog"))),
    h("button",{className:"theme-toggle",type:"button","aria-pressed":dark,onClick:()=>setDark(value=>!value)},
     h("span",null,"Dark theme"),h("span",{className:"theme-switch","aria-hidden":"true"}))),
   h("nav",{className:"catalog-scroll",ref:catalogNav,"aria-label":"Widget demos"},
    h("div",{className:"catalog-scroll-content"},h(CatalogSidebarTree,{activeId:widget.id}))),
   h("div",{className:"catalog-sidebar-foot"},h("a",{className:"repo",href:"https://github.com/Patrick-W-McMahon/dear-imreact"},"Back to GitHub repo"))),
  h("main",{className:"catalog-main"},
   h("header",{className:"catalog-hero"},
    h("div",{className:"eyebrow"},"Component / "+widget.tag),
    h("h1",{id:"component-heading",tabIndex:-1,ref:heading},widget.name),
    h("p",null,widget.summary),
    h(CatalogUpdate,{release:update}),
    h("div",{className:"example-guide"},"Imports shown for the open-source preview. Include the library stylesheet "," ",h("code",null,'import "dear-imreact/style.css";')," once in your app.")),
   h(WidgetExamples,{key:widget.id,widget,catalogTheme:dark?"dark":"light"})));
}
function WidgetExamples({widget,catalogTheme}){
 let index=0;
 const examples=items=>items.map(item=>h(Example,{key:item[0],item,index:index++,catalogTheme}));
 return widget.groups?h("div",{className:"examples"},...widget.groups.map(group=>
  h("section",{key:group.id,id:group.id,className:"window-dialog-style",tabIndex:-1,"aria-label":group.title},
   h("header",null,h("p",{className:"eyebrow"},group.title),h("p",null,group.summary)),
   h("div",{className:"examples"},...examples(group.examples)))))
  :h("div",{className:"examples"},...examples(widget.examples));
}
createRoot(document.getElementById("app")).render(h(App));
