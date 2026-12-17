# Canvas3D: SkyNet migration and Sketchfab comparison

Canvas3D is a renderer-agnostic React viewport. An application supplies a stable createRenderer callback, and gets normalized camera state, element dimensions, and a disposal lifecycle. No asset URLs, account data, loaders, or speech services are handled by the widget. Imports do not initialize a WebGL context.

SkyNet areas:
- Avatar Viewer and the lower-level Avatar Host: orbit, pan, zoom, free camera, floor grid, presets, avatar actions and camera/backdrop settings.
- Shared 3D renderer: full/upper/face framing, eased orbit and turntable, follow-head, lighting direction, VRM / glTF / FBX, animation playback, material variants, morphs, gaze, blink, lip sync, joint and avatar commands.
- Catalog previews and AI Chat stay on their current renderer until a renderer adapter can be exercised side by side. Keep existing camera settings/units, package sandbox, framing defaults, saved selections, and avatar-specific behavior; do not move credentials or application state into Dear IMReact.

Sketchfab comparison source: https://sketchfab.com/features
- Inspector: wireframe, matcap, normals, material/texture channels and UV inspection. Prioritize wireframe and material/mesh tree; then add diagnostics for UVs, textures, and bones.
- Annotation hotspots: model-space anchors and labeled camera bookmarks. Keep annotations optional.
- Clip controls: select, scrub, step, playback speed and loop. Use the renderer’s animation metadata and leave speech-driven cues separate.
- Additional viewing options: HDR environment choice/rotation, orthographic versus perspective, saved camera constraints, and opt-in fullscreen. VR is opt-in via a renderer capability callback; upload and publishing remain outside the viewer.

The features map gates orbit, pan, zoom, flight, grid, spin, lighting, reset and fullscreen independently. Setting inspector, annotations or animation to false also prevents their React content from mounting. Use wheelZoom="off" to block only wheel zoom and preserve page scrolling, or features.zoom=false to disable the built-in zoom gestures and buttons. Use features.orbit and features.pan to gate their gestures independently. A controlled view can constrain any camera setting while leaving commands available to trusted host controls. The controls use the package's style.css. A renderer is responsible for consuming the camera state and disposing GPU resources. Sketchfab is a behavior reference; no viewer code or assets are copied.


## Expanded viewer controls and image fidelity

Patrick requested independently optional fullscreen, theater mode, headset VR, model inspector, settings, help and animation controls. Ship real XR only after a supported headset test; never show a dead VR button. Inspection should cover wireframe, shading/material views, textures and UVs; animation controls should cover clip selection, playback, loop, speed and scrubbing. Start demos with Talking Skull, Expressive Robot and Fox; verify asset rights and renderer capabilities before publishing. Darkness Shibu is a possible fourth example, not approved for publication until its identity and rights are checked.

SkyNet already antialiases and caps backing-buffer density at 2x display density. Canvas3D quality presets supply a render pixel ratio, capped both by display density and total pixel budget. Auto is capped, not yet frame-time adaptive. A renderer can use that value for its backing buffer; the existing production SkyNet renderer is unchanged. For a real visual upgrade, keep authored texture and mesh detail, add optional HDR lighting and tone mapping, and optimize asset loading with compressed textures and mesh detail levels where source assets permit. Compare identical models, framing, and lighting; measure rendered pixel dimensions, frame time, and GPU memory on a representative desktop, a lower-power machine, and in theater mode. More canvas pixels cannot recover detail missing in a source mesh or texture.

## Embedding
Use layout="fill" inside a wrapper with a set height, e.g. a gallery tile, dock, or media strip. The viewport resizes from its own element dimensions, never window dimensions. Fill defaults to compact overlay controls, with controls="hidden" for an interactive thumbnail with no toolbar. The default standalone viewer puts Actions and playback inside the lower-left of the canvas, with icon buttons and upward-opening viewer menus at the lower-right. Features can be disabled independently; keyboard users can press Escape to close a viewer menu and return focus to its icon. Hosts can still disable viewport gestures or individual tools independently.

## Actions panel
Pass model clips, optional real Idle capability and an onChange callback in the actions prop. The button opens an upward-facing popup. Static Pose, optional Idle and supplied clips are separate choices; speed presets are 0.1×, 0.5×, 1× and 2×. No repeat plays once, Repeat once adds one replay of the selected clip, Repeat all cycles the model clips and excludes poses. An adapter can use nextCanvas3DClip at clip completion. The demo adapter must consume action changes and finish events before live integration is considered ready. Disable under features.animation, or leave actions absent for models without controls.

## Avatar signals and preview transport
Canvas3DRenderer.update receives host-owned avatarSignals (speech state, level and optional bands, and declarative expression weights). The default speech state is silent. This works with all UI hidden; no microphone, TTS, or network access originates in the component. SkyNet's existing jaw, blinking, expression and idle functions remain in the renderer adapter. Add transport for Avatar Viewer or Catalog previews only. It exposes play/pause, skip back/forward and a seek slider driven by the actual clip time. Hide transport during normal AI Chat use. Playback and avatar controls must be wired and tested together before deployment.

### SkyNet placement
Catalog item previews may pass actions, transport, inspector, and other allowed viewer controls. AI Chat's live Avatar panel must render Canvas3D with controls="hidden" (no toolbar, preview widgets, animation transport, or viewer overlays) while still passing avatarSignals and using the same rig and renderer. Page or plugin mounting must not subscribe to speech twice. Hiding the interface does not turn off avatar animation, expression updates, or speech-driven movement.

### Custom controls
Pass a React ref as commandsRef and hide the built-in UI with controls="hidden". The same view/action/transport inputs remain usable from custom controls: setView/resetView, setAction/replay, setPlaying/seek, theater, fullscreen, and supported VR. Existing onViewChange and renderer callbacks remain the observable app-level contract. For custom controls, provide actions and transport adapters even though their widgets are hidden. Explicitly disabled animation, transport, fullscreen, or VR reject the corresponding commands; hiding tools alone does not disable the capabilities. This is an in-process React API, not a public HTTP or unauthenticated iframe endpoint.


## Live review examples
The in-canvas demo shows the icon toolbar, optional axis gizmo, and a one-row Play/Pause, Next action, Actions, and seek bar. The demo’s top toggles let you hide each widget independently. The external-controls demo hides the entire internal UI and uses commandsRef to steer the same viewer. The current WebXR adapter is capability-gated and has mocked lifecycle coverage; immersive rendering has not been verified on a physical headset.

## Optional environment and lighting
Omit environment and lighting for the existing renderer defaults. A supporting renderer receives scene options as the optional fourth argument of update. Independent sky and ground descriptors can specify colors or texture URLs. Sky textures are equirectangular; the ground is a horizontal world-space plane and can tile its texture. For custom lighting pass a list of ambient, directional or point lights (world positions and optional targets, color, intensity and range as appropriate). Set replaceDefault only to replace the adapter’s normal lighting. The React viewport does not fetch texture URLs, require Three.js, or turn on any scene elements by itself.
