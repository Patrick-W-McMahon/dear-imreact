import {useId, useRef, useState} from "react";

export const canvas3DActionSpeeds = [.1,.5,1,2] as const;
export type Canvas3DActionSpeed = typeof canvas3DActionSpeeds[number];
export type Canvas3DRepeat = "none" | "once" | "all";
export type Canvas3DClip = {id:string; label:string};
export type Canvas3DAction = {kind:"static"} | {kind:"idle"} | {kind:"clip"; id:string};
export type Canvas3DActionState = {action:Canvas3DAction; speed:Canvas3DActionSpeed; repeat:Canvas3DRepeat};
export interface Canvas3DActionsProps {
  clips: readonly Canvas3DClip[];
  /** Only offer Idle if the host has a real idle pose, behavior, or clip. */
  idle?: boolean;
  value?: Canvas3DActionState;
  onChange(state: Canvas3DActionState): void;
  /** Replay the selected pose/clip from the beginning if the renderer supports it. */
  onReplay?: (state: Canvas3DActionState) => void;
}
export const defaultCanvas3DAction: Canvas3DActionState = {action:{kind:"static"},speed:1,repeat:"none"};

/** The next clip after playback completes. Pass completed=1 when the first play ends. */
export function nextCanvas3DClip(ids: readonly string[], current: string, mode: Canvas3DRepeat, completed: number): string | null {
  const at = ids.indexOf(current);
  if (at < 0 || mode === "none") return null;
  if (mode === "once") return completed === 1 ? current : null;
  return ids[(at+1)%ids.length] ?? null;
}

export function Canvas3DActions({clips,idle,value,onChange,onReplay}:Canvas3DActionsProps) {
  const [open,setOpen]=useState(false);
  const [local,setLocal]=useState(defaultCanvas3DAction);
  const state=value??local;
  const panel=useId();
  const trigger=useRef<HTMLButtonElement>(null);
  const select=useRef<HTMLSelectElement>(null);
  const available=clips.filter((clip,i)=>clip.id && clips.findIndex(x=>x.id===clip.id)===i);
  const action=state.action;
  const selected=action.kind==="clip" && available.some(c=>c.id===action.id) ? "clip:"+action.id :
    action.kind==="idle" && idle ? "idle" : "static";
  const patch=(delta:Partial<Canvas3DActionState>)=>{
    const next={...state,...delta};
    if(value===undefined)setLocal(next);
    onChange(next);
  };
  const close=()=>{setOpen(false);trigger.current?.focus();};
  return <div className="di-canvas3d-actions" onPointerDown={e=>e.stopPropagation()} onKeyDown={e=>{
    e.stopPropagation();
    if(open&&e.key==="Escape"){e.preventDefault();e.stopPropagation();close();}
  }}>
    <button type="button" ref={trigger} aria-expanded={open} aria-controls={panel}
      onClick={()=>{if(open)close();else{setOpen(true);requestAnimationFrame(()=>select.current?.focus());}}}>Actions</button>
    <div id={panel} className="di-canvas3d-action-panel" role="group" aria-label="Animation playback" hidden={!open}>
      <label>Action <select ref={select} value={selected} onChange={e=>{
        const v=e.target.value;
        patch({action:v==="idle"?{kind:"idle"}:v==="static"?{kind:"static"}:{kind:"clip",id:v.slice(5)}});
      }}>
        <option value="static">Static Pose</option>
        {idle && <option value="idle">Idle</option>}
        {available.map(c=><option key={c.id} value={"clip:"+c.id}>{c.label}</option>)}
      </select></label>
      <label>Speed <select value={state.speed} disabled={selected==="static"} onChange={e=>patch({speed:Number(e.target.value) as Canvas3DActionSpeed})}>
        {canvas3DActionSpeeds.map(speed=><option value={speed} key={speed}>{speed}×</option>)}
      </select></label>
      <label>Repeat <select value={state.repeat} disabled={!selected.startsWith("clip:")}
        onChange={e=>patch({repeat:e.target.value as Canvas3DRepeat})}>
        <option value="none">No repeat</option><option value="once">Repeat once</option><option value="all">Repeat all</option>
      </select></label>
      {onReplay && <button type="button" disabled={!selected.startsWith("clip:")} onClick={()=>onReplay(state)}>Restart clip</button>}
    </div>
  </div>;
}
