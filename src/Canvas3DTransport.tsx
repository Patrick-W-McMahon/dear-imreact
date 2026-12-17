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
export function Canvas3DTransport({time,duration,playing,skipSeconds=5,onPlayChange,onSeek}:Canvas3DTransportProps) {
  const end=canvas3DSeek(duration,duration), now=canvas3DSeek(time,end), step=Number.isFinite(skipSeconds)&&skipSeconds>0?skipSeconds:5;
  const seek=(seconds:number)=>onSeek(canvas3DSeek(seconds,end));
  return <div className="di-canvas3d-transport" role="group" aria-label="Animation transport"
    onPointerDown={e=>e.stopPropagation()} onKeyDown={e=>e.stopPropagation()}>
    <button type="button" disabled={!end} onClick={()=>onPlayChange(!playing)}>{playing?"Pause":"Play"}</button>
    <button type="button" aria-label={"Back "+step+" seconds"} disabled={!end||now===0} onClick={()=>seek(now-step)}>−{step}s</button>
    <button type="button" aria-label={"Forward "+step+" seconds"} disabled={!end||now===end} onClick={()=>seek(now+step)}>+{step}s</button>
    <input type="range" aria-label="Animation position" aria-valuetext={timeText(now)+" of "+timeText(end)}
      min={0} max={end||1} step="any" value={now} disabled={!end} onChange={e=>seek(e.target.valueAsNumber)}/>
    <span aria-hidden="true">{timeText(now)} / {timeText(end)}</span>
  </div>;
}
