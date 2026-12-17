import type {Canvas3DFloorGuide} from "./Canvas3DFloorGuide.js";
import {Canvas3DTransport, canvas3DSeek, type Canvas3DTransportProps} from "./Canvas3DTransport.js";
import {Canvas3DActions, defaultCanvas3DAction, canvas3DActionSpeeds, type Canvas3DActionState, type Canvas3DActionsProps} from "./Canvas3DActions.js";
import {useEffect, useImperativeHandle, useRef, useState, type CSSProperties, type ReactNode, type Ref} from "react";

export type Canvas3DQuality = "auto" | "performance" | "balanced" | "high";
export type Canvas3DView = {
  yaw: number; pitch: number; zoom: number; x: number; y: number; z: number;
  fov: number; grid: boolean; free: boolean; spin: number; light: number; lightAngle: number;
  quality: Canvas3DQuality;
  /** Visibility of the in-scene XYZ axes, separate from the corner gizmo. */
  floorAxes?: boolean;
};
export const defaultCanvas3DView: Readonly<Canvas3DView> = {
  yaw: 0, pitch: 0, zoom: 1, x: 0, y: 0, z: 0, fov: 28, grid: true, free: false,
  spin: 0, light: 1, lightAngle: 30, quality: "auto",
};
export type Canvas3DFeature = "orbit" | "pan" | "zoom" | "fly" | "grid" | "floorAxes" | "textOverlays" | "spin" | "lighting" |
  "reset" | "fullscreen" | "theater" | "vr" | "settings" | "help" | "inspector" | "annotations" | "animation" | "transport" | "gizmo" | "playButton" | "nextButton" | "actionsButton" | "seekBar" | "toolMenu";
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
export interface Canvas3DEnvironment {
  /** Equirectangular sky image. Omitting the sky keeps the canvas background unchanged. */
  sky?: false | {color?: string; textureUrl?: string};
  /** Optional horizontal plane; size and y are in renderer world units. */
  ground?: false | {color?: string; textureUrl?: string; size?: number; y?: number; repeat?: number};
}
type Canvas3DLightColor = {color?: string; intensity?: number};
export type Canvas3DLight = Canvas3DLightColor & (
  {type: "ambient"} |
  {type: "directional"; position: Vec3; target?: Vec3} |
  {type: "point"; position: Vec3; distance?: number}
);
export interface Canvas3DLighting {
  lights: readonly Canvas3DLight[];
  /** False by default; when true the adapter replaces its standard lighting. */
  replaceDefault?: boolean;
}
export interface Canvas3DSceneOptions {
  environment?: Canvas3DEnvironment;
  lighting?: Canvas3DLighting;
  floorGuide?: Canvas3DFloorGuide;
}
export interface Canvas3DRenderer {
  update(view: Canvas3DView, size: {width: number; height: number; pixelRatio: number}, signals: Canvas3DAvatarSignals, scene?: Canvas3DSceneOptions): void;
  dispose(): void;
}
export type Canvas3DLayout = "viewer" | "fill";
export type Canvas3DControls = "full" | "compact" | "hidden";
export type Canvas3DToolbarStyle = "bordered" | "borderless";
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
  /** Create or replace a non-interactive text overlay by ID. */
  setTextOverlay(overlay:Canvas3DTextOverlay): void;
  /** Draw plain text at x/y CSS pixels from the canvas top-left. */
  setHudText(id:string,x:number,y:number,text:string): void;
  removeTextOverlay(id:string): void;
}
export type Canvas3DTextPosition = "top-left" | "top-right" | "bottom-left" | "bottom-right" | {x:number;y:number};
export interface Canvas3DTextOverlay {
  id: string;
  text: string;
  position: Canvas3DTextPosition;
  /** Optional x/y inset in pixels from the assigned corner. */
  offset?: readonly [number, number];
}
export interface Canvas3DProps {
  /** Host-authored, non-interactive labels; independent of toolbar visibility. */
  textOverlays?: readonly Canvas3DTextOverlay[];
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
  /** Opt-in sky and ground configuration. Texture URLs are loaded only by a supporting adapter. */
  environment?: Canvas3DEnvironment;
  /** Host-defined lights, supported by the renderer adapter independently of the toolbar. */
  lighting?: Canvas3DLighting;
  /** Optional world-space floor grid and XYZ axes; requires renderer adapter support. */
  floorGuide?: Canvas3DFloorGuide;
  /** Ref for host-owned buttons, menus and remote-control bridges; separate from built-in UI. */
  commandsRef?: Ref<Canvas3DCommands>;
  /** Host supplies VR only after checking that its renderer and the device can enter XR. */
  onEnterVR?: () => void | Promise<void>;
  /** Fill a parent that sets an explicit height; viewer uses its own minimum height. */
  layout?: Canvas3DLayout;
  /** Compact controls open in a menu; hidden keeps viewport input but removes the toolbar. */
  controls?: Canvas3DControls;
  /** Border treatment for the in-canvas icon buttons. */
  toolbarStyle?: Canvas3DToolbarStyle;
  /** Use off to keep normal page scrolling while retaining host zoom commands. */
  wheelZoom?: "hover" | "focus" | "off";
  className?: string;
  style?: CSSProperties;
}
const axes = [
  {name:"X", color:"#ff777d", view:{yaw:90,pitch:0}, label:"Right view"},
  {name:"Y", color:"#9fe771", view:{yaw:0,pitch:-89}, label:"Top view"},
  {name:"Z", color:"#8cbcff", view:{yaw:0,pitch:0}, label:"Front view"},
] as const;
function Canvas3DGizmo({view,onSnap}:{view:Canvas3DView;onSnap:(next:Partial<Canvas3DView>)=>void}) {
  const yaw=view.yaw*rad,pitch=view.pitch*rad;
  const c=Math.cos(yaw),s=Math.sin(yaw),p=Math.sin(pitch),q=Math.cos(pitch);
  // Project the world axes onto the orbit camera's right/up basis, then paint far axes first.
  const tips=[[c,p*s,q*s],[0,q,-p],[-s,p*c,q*c]];
  const points=axes.map((axis,i)=>({axis,x:34+22*tips[i][0],y:34-22*tips[i][1],depth:tips[i][2]})).sort((a,b)=>a.depth-b.depth);
  return <div className="di-canvas3d-gizmo" role="group" aria-label="Camera axes"
      onPointerDown={e=>e.stopPropagation()} onKeyDown={e=>e.stopPropagation()}>
    <svg viewBox="0 0 68 68" aria-hidden="true">
      {points.map(({axis,x,y,depth})=><line key={axis.name} x1="34" y1="34" x2={x} y2={y}
        stroke={axis.color} strokeWidth="2" strokeLinecap="round" opacity={depth<-.05?.65:1}/>)}
      <circle cx="34" cy="34" r="2" fill="currentColor"/>
    </svg>
    {points.map(({axis,x,y})=><button key={axis.name} type="button" aria-label={axis.label+" ("+axis.name+")"}
      title={axis.label} style={{left:x/68*100+"%",top:y/68*100+"%",color:axis.color}}
      onClick={()=>onSnap({...axis.view,spin:0})}>{axis.name}</button>)}
  </div>;
}

const overlayIcons = {
  settings: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2",
  help: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 1 1 4 2.8c-1 .5-1 1.2-1 2.2m0 3h.01",
  inspector: "m12 2 9 5v10l-9 5-9-5V7zm0 10 9-5M12 12 3 7m9 5v10",
  theater: "M3 5h18v14H3zM3 8h18M3 16h18",
  fullscreen: "M9 3H3v6m12-6h6v6M3 15v6h6m12-6v6h-6",
  vr: "M2 8h20v11H15l-3-3-3 3H2zm5 5h.01m10 0h.01",
} as const;
function Canvas3DIcon({name}:{name:keyof typeof overlayIcons}) {
  return <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={overlayIcons[name]}/></svg>;
}
function Canvas3DPopup({name,label,children}:{name:keyof typeof overlayIcons;label:string;children:ReactNode}) {
  return <details className="di-canvas3d-popup" onKeyDown={e=>{
    if(e.key==="Escape"&&e.currentTarget.open){e.preventDefault();e.stopPropagation();e.currentTarget.open=false;e.currentTarget.querySelector("summary")?.focus();}
  }}><summary title={label} aria-label={label}><Canvas3DIcon name={name}/></summary>
    <div className="di-canvas3d-popup-panel" role="group" aria-label={label}>{children}</div>
  </details>;
}

export function Canvas3D({label, createRenderer, features, defaultView, view, onViewChange, onError,
  inspector, annotations, animation, actions, transport, avatarSignals, environment, lighting, floorGuide, textOverlays, commandsRef, onEnterVR, layout = "viewer", controls = layout === "fill" ? "compact" : "full", toolbarStyle = "bordered", wheelZoom = layout === "fill" ? "focus" : "hover", className, style}: Canvas3DProps) {
  const root = useRef<HTMLElement>(null), surface = useRef<HTMLDivElement>(null), stage = useRef<HTMLDivElement>(null);
  const [local, setLocal] = useState(() => canvas3DView(defaultView));
  const [theater, setTheater] = useState(false);
  const [commandLabels,setCommandLabels]=useState<ReadonlyMap<string,Canvas3DTextOverlay>>(()=>new Map());
  const labels=new Map(textOverlays?.map(item=>[item.id,item] as const));
  for(const [id,item] of commandLabels)labels.set(id,item);
  const [localAction,setLocalAction]=useState(defaultCanvas3DAction);
  const actionState=actions?.value??localAction;
  const enabled = (key: Canvas3DFeature) => features?.[key] !== false;
  const current = canvas3DView(view ?? local);
  const effective = {...current, quality: enabled("settings") ? current.quality : defaultCanvas3DView.quality, grid: enabled("grid") && current.grid, floorAxes: enabled("floorAxes") && !!current.floorAxes, free: enabled("fly") && current.free,
    spin: enabled("spin") ? current.spin : 0,
    light: enabled("lighting") ? current.light : defaultCanvas3DView.light,
    lightAngle: enabled("lighting") ? current.lightAngle : defaultCanvas3DView.lightAngle};
  const latest = useRef(effective); latest.current = effective;
  const signals = useRef(avatarSignals); signals.current=avatarSignals;
  const sceneOptions=useRef<Canvas3DSceneOptions>();sceneOptions.current=environment||lighting||floorGuide?{environment,lighting,floorGuide}:undefined;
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
          {...signals.current,speech:canvas3DSpeech(signals.current?.speech)},sceneOptions.current);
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
  const wheelChange=useRef(change);wheelChange.current=change;
  const wheelEnabled=enabled("zoom")&&wheelZoom!=="off";
  useEffect(()=>{
    const el=stage.current;
    if(!el||!wheelEnabled)return;
    const wheel=(event:WheelEvent)=>{
      if(event.ctrlKey||event.metaKey||!event.deltaY||wheelZoom==="focus"&&document.activeElement!==el)return;
      if(event.target instanceof Element&&event.target.closest("button,input,select,summary,a,.di-canvas3d-popup-panel,.di-canvas3d-action-panel,.di-canvas3d-transport,.di-canvas3d-gizmo"))return;
      event.preventDefault();
      const pixels=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?el.clientHeight:1);
      wheelChange.current({zoom:latest.current.zoom*Math.exp(-pixels*.001)});
    };
    el.addEventListener("wheel",wheel,{passive:false});
    return ()=>el.removeEventListener("wheel",wheel);
  },[wheelEnabled,wheelZoom]);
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
  const actionClips=actions?.clips.filter(c=>c.id)??[];
  const nextAction=()=>{
    const at=actionState.action.kind==="clip"?actionClips.findIndex(c=>actionState.action.kind==="clip"&&actionState.action.id===c.id):-1;
    const clip=actionClips[(at+1)%actionClips.length];
    if(clip)setAction({...actionState,action:{kind:"clip",id:clip.id}});
  };
  const setTextOverlay=(item:Canvas3DTextOverlay)=>setCommandLabels(old=>{
    const previous=old.get(item.id), position=item.position;
    const samePosition=typeof position==="string" ? previous?.position===position :
      typeof previous?.position==="object" && previous.position.x===position.x && previous.position.y===position.y;
    if(previous?.text===item.text&&samePosition&&previous.offset?.[0]===item.offset?.[0]&&previous.offset?.[1]===item.offset?.[1])return old;
    const next=new Map(old);next.set(item.id,{...item,position:typeof position==="string"?position:{...position}});return next;
  });
  useImperativeHandle(commandsRef,() => ({
    getView:()=>({...current}),setView:change,resetView:reset,setTheater,
    toggleFullscreen,enterVR,getAction:()=>actionState,setAction,
    setTextOverlay,
    setHudText:(id,x,y,text)=>setTextOverlay({id,text,position:{x,y}}),
    removeTextOverlay:id=>setCommandLabels(old=>{
      if(!old.has(id))return old;
      const next=new Map(old);next.delete(id);return next;
    }),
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
      {floorGuide?.axes && enabled("floorAxes") && <button type="button" aria-pressed={effective.floorAxes} onClick={()=>change({floorAxes:!current.floorAxes})}>Floor axes</button>}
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
  const overlay = <div className="di-canvas3d-overlay" data-toolbar-style={toolbarStyle} role="group" aria-label={label+" controls"}
      onPointerDown={e=>e.stopPropagation()} onKeyDown={e=>e.stopPropagation()}>
    <div className="di-canvas3d-overlay-start">
      {canTransport&&transport?
        <Canvas3DTransport {...transport} timeline={{
          showPlay:enabled("playButton"),showNext:enabled("nextButton"),showProgress:enabled("seekBar"),
          actionsControl:enabled("actionsButton")&&actions&&<Canvas3DActions {...actions} value={actionState} onChange={setAction}/>,
          onNextAction:actionClips.length?nextAction:undefined,canStart:actionClips.length>0,
        }} onPlayChange={playing=>{
          if(playing&&!(transport.duration>0)&&actionClips.length){nextAction();return;}
          transport.onPlayChange(playing);
        }}/>:
        enabled("animation")&&enabled("actionsButton")&&actions&&<Canvas3DActions {...actions} value={actionState} onChange={setAction}/>}
    </div>
    <div className="di-canvas3d-overlay-end">
      {enabled("inspector") && inspector && <Canvas3DPopup name="inspector" label="Model inspector">{inspector}</Canvas3DPopup>}
      {enabled("toolMenu") && (enabled("settings") || enabled("reset") || enabled("zoom") || enabled("grid") || (floorGuide?.axes && enabled("floorAxes")) || enabled("fly") || enabled("spin") || enabled("lighting")) &&
       <Canvas3DPopup name="settings" label={enabled("settings") ? "Viewer settings" : "Camera tools"}>
         {enabled("settings") && <label>Image quality <select value={effective.quality} onChange={e=>change({quality:e.target.value as Canvas3DQuality})}>
           <option value="auto">Auto</option><option value="performance">Performance</option><option value="balanced">Balanced</option><option value="high">High</option>
         </select></label>}
         {enabled("reset") && <button type="button" onClick={reset}>Reset view</button>}
         {enabled("zoom") && <><button type="button" onClick={()=>change({zoom:current.zoom*1.2})}>Zoom in</button><button type="button" onClick={()=>change({zoom:current.zoom/1.2})}>Zoom out</button></>}
         {enabled("grid") && <button type="button" aria-pressed={effective.grid} onClick={()=>change({grid:!current.grid})}>Grid</button>}
         {floorGuide?.axes && enabled("floorAxes") && <button type="button" aria-pressed={effective.floorAxes} onClick={()=>change({floorAxes:!current.floorAxes})}>Floor axes</button>}
         {enabled("fly") && <button type="button" aria-pressed={effective.free} onClick={()=>change({free:!current.free})}>Free camera</button>}
         {enabled("spin") && <button type="button" aria-pressed={!!effective.spin} onClick={()=>change({spin:current.spin?0:18})}>Turntable</button>}
         {enabled("lighting") && <label>Light <input type="range" min={0} max={4} step={.05} value={current.light} onChange={e=>change({light:+e.target.value})}/></label>}
       </Canvas3DPopup>}
      {enabled("help") && <Canvas3DPopup name="help" label="Help"><p>
        {enabled("orbit") && "Drag or use the arrow keys to orbit. "}
        {enabled("pan") && "Right-drag or Shift-drag to pan. "}
        {enabled("zoom") && (wheelZoom==="hover" ? "Scroll over the canvas to zoom, or use + and -. " : wheelZoom==="focus" ? "Focus the canvas and scroll or use + and - to zoom. " : "Use + and - to zoom. ")}
        {enabled("fly") && "With Free camera on, use W A S D and Q E to move."}
      </p></Canvas3DPopup>}
      {enabled("theater") && <button type="button" title="Theater mode" aria-label="Theater mode" aria-pressed={theater} onClick={()=>setTheater(!theater)}><Canvas3DIcon name="theater"/></button>}
      {enabled("vr") && onEnterVR && <button type="button" title="View in VR" aria-label="View in VR" onClick={()=>void enterVR()}><Canvas3DIcon name="vr"/></button>}
      {enabled("fullscreen") && <button type="button" title="Fullscreen" aria-label="Fullscreen" onClick={()=>void toggleFullscreen()}><Canvas3DIcon name="fullscreen"/></button>}
    </div>
  </div>;
  return <section ref={root} className={["di-canvas3d",className].filter(Boolean).join(" ")} aria-label={label} data-layout={layout} data-controls={controls} data-theater={enabled("theater") && theater ? "true" : undefined} style={style}>
    <div ref={stage} tabIndex={0} role="region" aria-label={label + " viewport"} className="di-canvas3d-stage"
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
      {enabled("textOverlays") && [...labels.values()].filter(item=>item.text.trim()).map(({id,text,position,offset}) =>
        <span key={id} className="di-canvas3d-text-overlay" data-text-overlay-id={id} data-position={typeof position==="string"?position:"xy"} style={typeof position==="object" ? {left: Number.isFinite(position.x)?position.x:0,top:Number.isFinite(position.y)?position.y:0} : offset ? {
          "--di-canvas3d-label-x": Math.max(0,Number.isFinite(offset[0])?offset[0]:0)+"px",
          "--di-canvas3d-label-y": Math.max(0,Number.isFinite(offset[1])?offset[1]:0)+"px",
        } as CSSProperties : undefined}>{text}</span>)}
      {failed && <div className="di-canvas3d-error" role="status">3D preview unavailable.</div>}
      {controls !== "hidden" && enabled("annotations") && annotations && <div className="di-canvas3d-annotations" onPointerDown={e => e.stopPropagation()}>{annotations}</div>}
      {controls === "compact" && enabled("animation") && enabled("actionsButton") && actions && <Canvas3DActions {...actions} value={actionState} onChange={setAction}/>}
      {controls === "full" && overlay}
      {controls !== "hidden" && features?.gizmo === true && <Canvas3DGizmo view={effective} onSnap={change}/>}
    </div>
    {controls === "compact" && canTransport && transport && <Canvas3DTransport {...transport}/>}
    {controls === "compact" && <details className="di-canvas3d-compact"><summary aria-label={label + " controls"}>Controls</summary>{tools}</details>}
    {controls === "compact" && enabled("inspector") && inspector}
    {controls !== "hidden" && enabled("animation") && animation}
  </section>;
}
