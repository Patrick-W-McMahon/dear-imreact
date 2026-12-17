import type {ReactNode} from "react";

export interface Canvas3DTransportProps {
  time: number; duration: number; playing: boolean; skipSeconds?: number;
  onPlayChange(playing:boolean):void;
  onSeek(seconds:number):void;
}
export function canvas3DSeek(time:number, duration:number) {
  return Math.min(Number.isFinite(duration)?Math.max(0,duration):0, Number.isFinite(time)?Math.max(0,time):0);
}
function timeText(s:number) {
  const sec=Math.floor(s);return Math.floor(sec/60)+":"+String(sec%60).padStart(2,"0");
}
type TimelineUi = {actionsControl:ReactNode; onNextAction?:()=>void; canStart?:boolean; showPlay?:boolean; showNext?:boolean; showProgress?:boolean};
export function Canvas3DTransport({time,duration,playing,skipSeconds=5,onPlayChange,onSeek,timeline}:Canvas3DTransportProps & {timeline?:TimelineUi}) {
  const end=canvas3DSeek(duration,duration), now=canvas3DSeek(time,end), step=Number.isFinite(skipSeconds)&&skipSeconds>0?skipSeconds:5;
  const seek=(seconds:number)=>onSeek(canvas3DSeek(seconds,end));
  return <div className={"di-canvas3d-transport"+(timeline?" di-canvas3d-transport-inline":"")} role="group" aria-label="Animation transport"
    onPointerDown={e=>e.stopPropagation()} onKeyDown={e=>e.stopPropagation()}>
    {timeline?.showPlay!==false&&<button type="button" className="di-canvas3d-play-button" title={playing?"Pause":"Play"} aria-label={playing?"Pause":"Play"}
      disabled={!end&&!timeline?.canStart} onClick={()=>onPlayChange(!playing)}>{timeline?
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d={playing?"M6 4h4v16H6zm8 0h4v16h-4z":"M6 4v16l14-8z"}/></svg>:(playing?"Pause":"Play")}</button>}
    {timeline?<>{timeline.showNext!==false&&<button type="button" title="Next action" aria-label="Next action" disabled={!timeline.onNextAction} onClick={timeline.onNextAction}>
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M3 5v14l12-7zm14 0h3v14h-3z"/></svg>
    </button>}{timeline.actionsControl}</>:<>
      <button type="button" aria-label={"Back "+step+" seconds"} disabled={!end||now===0} onClick={()=>seek(now-step)}>-{step}s</button>
      <button type="button" aria-label={"Forward "+step+" seconds"} disabled={!end||now===end} onClick={()=>seek(now+step)}>+{step}s</button>
    </>}
    {timeline?.showProgress!==false&&<><input type="range" aria-label="Animation position" aria-valuetext={timeText(now)+" of "+timeText(end)}
      min={0} max={end||1} step="any" value={now} disabled={!end} onChange={e=>seek(e.target.valueAsNumber)}/>
    <span aria-hidden="true">{timeText(now)} / {timeText(end)}</span></>}
  </div>;
}
