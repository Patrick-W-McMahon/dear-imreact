import {useId, useRef, useState} from "react";

export const canvas3DActionSpeeds = [.1,.5,1,2] as const;
export type Canvas3DActionSpeed = typeof canvas3DActionSpeeds[number];
export type Canvas3DRepeat = "none" | "once" | "all";
export type Canvas3DClip = {id:string; label:string};
export type Canvas3DAction = {kind:"static"} | {kind:"idle"} | {kind:"clip"; id:string};
export type Canvas3DActionState = {action:Canvas3DAction; speed:Canvas3DActionSpeed; repeat:Canvas3DRepeat};
export interface Canvas3DActionsProps {
  clips: readonly Canvas3DClip[];
  /** One-shot host actions. Unlike clips, these do not affect playback or repeat. */
  commands?: readonly {id:string;label:string;description?:string}[];
  onCommand?: (id:string)=>void;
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

function RepeatIcon({mode}:{mode:Canvas3DRepeat}) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none"
    stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <path d="m17 3 4 4-4 4m4-4H7a4 4 0 0 0-4 4v1m4 9-4-4 4-4m-4 4h14a4 4 0 0 0 4-4v-1"/>
    {mode==="none"&&<path d="M4 3l16 18"/>}
    {mode==="once"&&<path d="m10 11 2-1v5"/>}
  </svg>;
}

export function Canvas3DActions({clips,commands,onCommand,idle,value,onChange,onReplay}:Canvas3DActionsProps) {
  const [open,setOpen]=useState(false);
  const [local,setLocal]=useState(defaultCanvas3DAction);
  const state=value??local;
  const panel=useId();
  const trigger=useRef<HTMLButtonElement>(null);
  const list=useRef<HTMLDivElement>(null);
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
      onClick={()=>{if(open)close();else{setOpen(true);requestAnimationFrame(()=>list.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus());}}}>Actions</button>
    <div id={panel} className="di-canvas3d-action-panel" role="group" aria-label="Animation playback" hidden={!open}>
      {available.length>0&&<><div className="di-canvas3d-action-strip" role="group" aria-label="Repeat">
        {([["none","No repeat"],["once","Repeat once"],["all","Repeat all"]] as const).map(([mode,label])=>
          <button type="button" key={mode} aria-pressed={state.repeat===mode} disabled={!available.length}
            title={label} aria-label={label} onClick={()=>patch({repeat:mode})}><RepeatIcon mode={mode}/></button>)}
      </div>
      <div className="di-canvas3d-action-strip" role="group" aria-label="Playback speed">
        {canvas3DActionSpeeds.map(speed=><button type="button" key={speed} aria-pressed={state.speed===speed}
          disabled={!available.length} onClick={()=>patch({speed})}>{speed}x</button>)}
      </div>
      </>}
      <div ref={list} className="di-canvas3d-action-list" role="group" aria-label="Available actions">
        {(available.length>0||idle)&&<button type="button" aria-pressed={selected==="static"} onClick={()=>patch({action:{kind:"static"}})}>Static Pose</button>}
        {idle&&<button type="button" aria-pressed={selected==="idle"} onClick={()=>patch({action:{kind:"idle"}})}>Idle</button>}
        {commands?.map(command=><button type="button" key={"command:"+command.id} title={command.description||command.label}
          onClick={()=>onCommand?.(command.id)}>{command.label}</button>)}
        {available.map(clip=><button type="button" key={clip.id} title={clip.label} aria-pressed={selected==="clip:"+clip.id}
          onClick={()=>patch({action:{kind:"clip",id:clip.id}})}>{clip.label}</button>)}
      </div>
      {onReplay && <button type="button" disabled={!selected.startsWith("clip:")} onClick={()=>onReplay(state)}>Restart clip</button>}
    </div>
  </div>;
}
