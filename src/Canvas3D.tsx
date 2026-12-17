import {Canvas3DTransport, canvas3DSeek, type Canvas3DTransportProps} from "./Canvas3DTransport.js";
import {Canvas3DActions, defaultCanvas3DAction, canvas3DActionSpeeds, type Canvas3DActionState, type Canvas3DActionsProps} from "./Canvas3DActions.js";
import {useEffect, useImperativeHandle, useRef, useState, type CSSProperties, type ReactNode, type Ref} from "react";

export type Canvas3DQuality = "auto" | "performance" | "balanced" | "high";
export type Canvas3DView = {
  yaw: number; pitch: number; zoom: number; x: number; y: number; z: number;
  fov: number; grid: boolean; free: boolean; spin: number; light: number; lightAngle: number;
  quality: Canvas3DQuality;
};
export const defaultCanvas3DView: Readonly<Canvas3DView> = {
  yaw: 0, pitch: 0, zoom: 1, x: 0, y: 0, z: 0, fov: 28, grid: true, free: false,
  spin: 0, light: 1, lightAngle: 30, quality: "auto",
};
export type Canvas3DFeature = "orbit" | "pan" | "zoom" | "fly" | "grid" | "spin" | "lighting" |
  "reset" | "fullscreen" | "theater" | "vr" | "settings" | "help" | "inspector" | "annotations" | "animation" | "transport";
export type Canvas3DFeatures = Partial<Record<Canvas3DFeature, boolean>>;
type Vec3 = readonly [number, number, number];
const rad = Math.PI / 180;
export function canvas3DPixelRatio(quality: Canvas3DQuality, width: number, height: number, devicePixelRatio: number) {
  const caps = {auto: [2, 4_000_000], performance: [1, 1_500_000], balanced: [1.5, 3_000_000], high: [3, 8_000_000]};
  const [density, pixels] = caps[quality] ?? caps.auto;
  const finite = (n: number) => Number.isFinite(n) && n > 0 ? n : 1;
  return Math.min(density, finite(devicePixelRatio), Math.sqrt(pixels / (finite(width) * finite(height))));
}
const limit = (n: number, min: number, max: number, fallback: number) =>
  Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
export function canvas3DView(value: Partial<Canvas3DView> = {}): Canvas3DView {
  const v = {...defaultCanvas3DView, ...value};
  return {...v, yaw: Number.isFinite(v.yaw) ? v.yaw : 0,
    pitch: limit(v.pitch, -89, 89, 0), zoom: limit(v.zoom, .1, 20, 1),
    x: limit(v.x, -100, 100, 0), y: limit(v.y, -100, 100, 0), z: limit(v.z, -100, 100, 0),
    fov: limit(v.fov, 10, 100, 28), spin: limit(v.spin, -360, 360, 0),
    light: limit(v.light, 0, 4, 1), lightAngle: limit(v.lightAngle, -360, 360, 30)};
}
/** SkyNet's orbit camera math, independent of Three.js and avatar assets. */
export function resolveCanvas3DCamera(value: Partial<Canvas3DView>, focus: Vec3, baseDistance: number, aspect: number, spinOffset = 0) {
  const v = canvas3DView(value), dist = Math.max(.001, baseDistance) / v.zoom;
  const a = (v.yaw + spinOffset) * rad, p = v.pitch * rad;
  const dx = Math.sin(a) * Math.cos(p), dy = -Math.sin(p), dz = Math.cos(a) * Math.cos(p);
  const span = dist * Math.tan(v.fov * rad / 2), forward = v.z * baseDistance * .5;
  const target: Vec3 = [focus[0] - v.x * span * aspect * Math.cos(a) - forward * dx,
    focus[1] - v.y * span - forward * dy, focus[2] + v.x * span * aspect * Math.sin(a) - forward * dz];
  const position: Vec3 = [target[0] + dist * dx, target[1] + dist * dy, target[2] + dist * dz];
  return {position, target, fov: v.fov};
}
export interface Canvas3DSpeech {
  state: "idle" | "listening" | "thinking" | "speaking";
  level: number;
  bands?: readonly number[];
}
export interface Canvas3DAvatarSignals {
  speech?: Canvas3DSpeech;
  /** Latest declarative expression weights. Renderer owns model-specific mapping. */
  expressions?: Readonly<Record<string,number>>;
}
export function canvas3DSpeech(input?: Canvas3DSpeech): Canvas3DSpeech {
  if (!input) return {state:"idle",level:0};
  return {state:input.state,level:limit(input.level,0,1,0),
    ...(input.bands ? {bands:input.bands.slice(0,8).map(v=>limit(v,0,1,0))} : {})};
}
export interface Canvas3DRenderer {
  update(view: Canvas3DView, size: {width: number; height: number; pixelRatio: number}, signals: Canvas3DAvatarSignals): void;
  dispose(): void;
}
export type Canvas3DLayout = "viewer" | "fill";
export type Canvas3DControls = "full" | "compact" | "hidden";
export interface Canvas3DCommands {
  getView(): Canvas3DView;
  setView(view: Partial<Canvas3DView>): void;
  resetView(): void;
  setTheater(enabled:boolean): void;
  toggleFullscreen(): Promise<boolean>;
  enterVR(): Promise<boolean>;
  getAction(): Canvas3DActionState;
  setAction(state:Canvas3DActionState): boolean;
  replay(): boolean;
  setPlaying(playing:boolean): boolean;
  seek(seconds:number): boolean;
}
export interface Canvas3DProps {
  label: string;
  createRenderer: (surface: HTMLDivElement) => Canvas3DRenderer;
  features?: Canvas3DFeatures;
  defaultView?: Partial<Canvas3DView>;
  view?: Canvas3DView;
  onViewChange?: (view: Canvas3DView) => void;
  onError?: (error: unknown) => void;
  inspector?: ReactNode; annotations?: ReactNode; animation?: ReactNode;
  actions?: Canvas3DActionsProps;
  transport?: Canvas3DTransportProps;
  /** Host-owned speech and expressions; independent of visible viewer controls. */
  avatarSignals?: Canvas3DAvatarSignals;
  /** Ref for host-owned buttons, menus and remote-control bridges; separate from built-in UI. */
  commandsRef?: Ref<Canvas3DCommands>;
  /** Host supplies VR only after checking that its renderer and the device can enter XR. */
  onEnterVR?: () => void | Promise<void>;
  /** Fill a parent that sets an explicit height; viewer uses its own minimum height. */
  layout?: Canvas3DLayout;
  /** Compact controls open in a menu; hidden keeps viewport input but removes the toolbar. */
  controls?: Canvas3DControls;
  className?: string;
  style?: CSSProperties;
}
export function Canvas3D({label, createRenderer, features, defaultView, view, onViewChange, onError,
  inspector, annotations, animation, actions, transport, avatarSignals, commandsRef, onEnterVR, layout = "viewer", controls = layout === "fill" ? "compact" : "full", className, style}: Canvas3DProps) {
  const root = useRef<HTMLElement>(null), surface = useRef<HTMLDivElement>(null);
  const [local, setLocal] = useState(() => canvas3DView(defaultView));
  const [theater, setTheater] = useState(false);
  const [localAction,setLocalAction]=useState(defaultCanvas3DAction);
  const actionState=actions?.value??localAction;
  const enabled = (key: Canvas3DFeature) => features?.[key] !== false;
  const current = canvas3DView(view ?? local);
  const effective = {...current, quality: enabled("settings") ? current.quality : defaultCanvas3DView.quality, grid: enabled("grid") && current.grid, free: enabled("fly") && current.free,
    spin: enabled("spin") ? current.spin : 0,
    light: enabled("lighting") ? current.light : defaultCanvas3DView.light,
    lightAngle: enabled("lighting") ? current.lightAngle : defaultCanvas3DView.lightAngle};
  const latest = useRef(effective); latest.current = effective;
  const signals = useRef(avatarSignals); signals.current=avatarSignals;
  const error = useRef(onError); error.current = onError;
  const update = useRef<(() => void) | null>(null);
  const drag = useRef<{id: number; x: number; y: number; view: Canvas3DView; pan: boolean} | null>(null);
  const [failed, setFailed] = useState(false);
  const change = (next: Partial<Canvas3DView>) => {
    const v = canvas3DView({...current, ...next});
    if (view === undefined) setLocal(v);
    onViewChange?.(v);
  };
  useEffect(() => {
    const el = surface.current;
    if (!el) return;
    let renderer: Canvas3DRenderer | undefined;
    setFailed(false);
    const draw = () => {
      if (!renderer) return;
      try {
        const width = Math.max(1, el.clientWidth), height = Math.max(1, el.clientHeight);
        renderer.update(latest.current, {width,height,pixelRatio:canvas3DPixelRatio(latest.current.quality,width,height,window.devicePixelRatio)},
          {...signals.current,speech:canvas3DSpeech(signals.current?.speech)});
      }
      catch (e) { setFailed(true); error.current?.(e); }
    };
    try { renderer = createRenderer(el); }
    catch (e) { setFailed(true); error.current?.(e); return; }
    update.current = draw;
    const observer = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(draw);
    observer?.observe(el);
    draw();
    return () => { update.current = null; observer?.disconnect(); renderer?.dispose(); };
  }, [createRenderer]);
  useEffect(() => { update.current?.(); });
  const reset = () => change(canvas3DView(defaultView));
  const setAction = (next:Canvas3DActionState) => {
    if(!actions || !enabled("animation") || !canvas3DActionSpeeds.includes(next.speed))return false;
    const a=next.action;
    if(a.kind==="idle"&&!actions.idle || a.kind==="clip"&&!actions.clips.some(c=>c.id===a.id))return false;
    if(actions.value===undefined)setLocalAction(next);
    actions.onChange(next);return true;
  };
  const toggleFullscreen = async () => {
    if(!enabled("fullscreen")||!root.current)return false;
    try {
      const action=document.fullscreenElement===root.current ? document.exitFullscreen?.() : root.current.requestFullscreen?.();
      if(!action)return false;
      await action;return true;
    } catch(e) {error.current?.(e);return false;}
  };
  const enterVR = async () => {
    if(!enabled("vr")||!onEnterVR)return false;
    try{await onEnterVR();return true;}catch(e){error.current?.(e);return false;}
  };
  const canTransport=!!transport&&enabled("animation")&&enabled("transport");
  useImperativeHandle(commandsRef,() => ({
    getView:()=>({...current}),setView:change,resetView:reset,setTheater,
    toggleFullscreen,enterVR,getAction:()=>actionState,setAction,
    replay:()=>{if(!enabled("animation")||!actions?.onReplay||actionState.action.kind!=="clip")return false;
      actions.onReplay(actionState);return true;},
    setPlaying:(playing)=>{if(!canTransport||!transport)return false;transport.onPlayChange(playing);return true;},
    seek:(seconds)=>{if(!canTransport||!transport)return false;transport.onSeek(canvas3DSeek(seconds,transport.duration));return true;},
  }));

  const tools = <div className="di-canvas3d-tools" role="group" aria-label={label + " controls"}>
      {enabled("reset") && <button type="button" onClick={reset}>Reset view</button>}
      {enabled("zoom") && <><button type="button" aria-label="Zoom in" onClick={() => change({zoom:current.zoom*1.2})}>+</button>
        <button type="button" aria-label="Zoom out" onClick={() => change({zoom:current.zoom/1.2})}>−</button></>}
      {enabled("grid") && <button type="button" aria-pressed={effective.grid} onClick={() => change({grid:!current.grid})}>Grid</button>}
      {enabled("fly") && <button type="button" aria-pressed={effective.free} onClick={() => change({free:!current.free})}>Free camera</button>}
      {enabled("spin") && <button type="button" aria-pressed={!!effective.spin} onClick={() => change({spin:current.spin?0:18})}>Turntable</button>}
      {enabled("lighting") && <label>Light <input type="range" min={0} max={4} step={.05} value={current.light}
        onChange={e => change({light:+e.target.value})}/></label>}
      {enabled("theater") && <button type="button" aria-pressed={theater} onClick={() => setTheater(!theater)}>Theater mode</button>}
      {enabled("vr") && onEnterVR && <button type="button" onClick={()=>void enterVR()}>View in VR</button>}
      {enabled("settings") && <details><summary aria-label="Viewer settings">Settings</summary><label>Image quality <select
        value={effective.quality} onChange={e => change({quality:e.target.value as Canvas3DQuality})}>
        <option value="auto">Auto</option><option value="performance">Performance</option>
        <option value="balanced">Balanced</option><option value="high">High</option>
      </select></label></details>}
      {enabled("help") && <details><summary>Help</summary><p>
        {enabled("orbit") && "Drag or use the arrow keys to orbit. "}
        {enabled("pan") && "Right-drag or Shift-drag to pan. "}
        {enabled("zoom") && "Focus the canvas and scroll or use + and − to zoom. "}
        {enabled("fly") && "With Free camera on, use W A S D and Q E to move."}
      </p></details>}
      {enabled("fullscreen") && <button type="button" onClick={()=>void toggleFullscreen()}>Fullscreen</button>}
  </div>;
  return <section ref={root} className={["di-canvas3d",className].filter(Boolean).join(" ")} aria-label={label} data-layout={layout} data-controls={controls} data-theater={enabled("theater") && theater ? "true" : undefined} style={style}>
    <div tabIndex={0} role="region" aria-label={label + " viewport"} className="di-canvas3d-stage"
      onContextMenu={e => { if (enabled("pan")) e.preventDefault(); }}
      onPointerDown={e => {
        const pan = e.button === 2 || (e.button === 0 && e.shiftKey);
        if ((!pan && (e.button !== 0 || !enabled("orbit"))) || (pan && !enabled("pan"))) return;
        e.currentTarget.focus(); e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = {id:e.pointerId,x:e.clientX,y:e.clientY,view:current,pan};
      }}
      onPointerMove={e => {
        const d=drag.current; if (d?.id !== e.pointerId) return;
        const x=e.clientX-d.x, y=e.clientY-d.y;
        if (d.pan && enabled("pan")) change({x:d.view.x+2*x/e.currentTarget.clientWidth,y:d.view.y+2*y/e.currentTarget.clientHeight});
        else if (!d.pan && enabled("orbit")) change({yaw:d.view.yaw-x*.4,pitch:d.view.pitch+y*.4});
      }}
      onLostPointerCapture={() => { drag.current = null; }}
      onWheel={e => { if (enabled("zoom") && document.activeElement === e.currentTarget) change({zoom:current.zoom*Math.exp(-e.deltaY*.001)}); }}
      onKeyDown={e => {
        const k=e.key.toLowerCase(), step=e.shiftKey?.18:.06;
        if (enabled("fly") && current.free && "wasdqe".includes(k) && k.length===1) {
          change({x:current.x+(k==="d"?step:k==="a"?-step:0),y:current.y+(k==="q"?step:k==="e"?-step:0),z:current.z+(k==="w"?step:k==="s"?-step:0)});
        } else if (enabled("orbit") && ["arrowleft","arrowright","arrowup","arrowdown"].includes(k)) {
          change({yaw:current.yaw+(k==="arrowleft"?-8:k==="arrowright"?8:0),pitch:current.pitch+(k==="arrowup"?-8:k==="arrowdown"?8:0)});
        } else if (enabled("zoom") && ["+","=","-"].includes(k)) change({zoom:current.zoom*(k==="-"?.9:1.1)});
        else if (enabled("reset") && k==="0") reset();
        else return;
        e.preventDefault();
      }}>
      <div className="di-canvas3d-surface" ref={surface}/>
      {failed && <div className="di-canvas3d-error" role="status">3D preview unavailable.</div>}
      {controls !== "hidden" && enabled("annotations") && annotations && <div className="di-canvas3d-annotations" onPointerDown={e => e.stopPropagation()}>{annotations}</div>}
      {controls !== "hidden" && enabled("animation") && actions && <Canvas3DActions {...actions} value={actionState} onChange={setAction}/> }
    </div>
    {controls !== "hidden" && enabled("animation") && enabled("transport") && transport && <Canvas3DTransport {...transport}/>}
    {controls === "full" && tools}
    {controls === "compact" && <details className="di-canvas3d-compact"><summary aria-label={label + " controls"}>Controls</summary>{tools}</details>}
    {controls !== "hidden" && enabled("inspector") && inspector}
    {controls !== "hidden" && enabled("animation") && animation}
  </section>;
}
