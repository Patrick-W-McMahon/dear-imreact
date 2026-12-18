import {useId,type CSSProperties,type ReactNode} from "react";


export type VolumeMeterVariant="needle"|"bar"|"segments"|"tuner"|"speedometer"|"color-horizontal"|"color-vertical"|"ham-radio";
export type VolumeMeterTheme="inherit"|"light"|"dark";
export type VolumeMeterFace="default"|"amber"|"phosphor"|"ice"|"ruby"|"matte"|"plastic-black"|"plastic-yellow"|"plastic-white";
export interface VolumeMeterProps {
  /** A presentation-only level between 0 and 1. Null means unavailable, not silence. */
  level:number|null;
  /** Enables direct adjustment for the horizontal and vertical color variants. */
  onLevelChange?:(level:number)=>void;
  label?:string;
  variant?:VolumeMeterVariant;
  theme?:VolumeMeterTheme;
  /** Optional treatment of the meter face; independent of the surrounding theme. */
  face?:VolumeMeterFace;
  /** Custom CSS color or image of the instrument face, overriding the preset finish. */
  faceColor?:CSSProperties["backgroundColor"];
  faceImage?:CSSProperties["backgroundImage"];
  /** Optional decorative layer behind the scale, such as a caller-rendered canvas. */
  faceContent?:ReactNode;
  /** Optional solid pointer color for analog and tuner styles. */
  needleColor?:CSSProperties["color"];
  showReading?:boolean;
  className?:string;
  style?:CSSProperties;
}
const mark=(radius:number,ratio:number)=>{
  const a=(-146+112*ratio)*Math.PI/180;
  return {x:110+Math.cos(a)*radius,y:103+Math.sin(a)*radius};
};
const arcStart=mark(84,0),arcEnd=mark(84,1);
const arc=`M${arcStart.x} ${arcStart.y} A84 84 0 0 1 ${arcEnd.x} ${arcEnd.y}`;
export function VolumeMeter({level,onLevelChange,label="Voice level",variant="needle",theme="inherit",face="default",faceColor,faceImage,faceContent,needleColor,showReading=true,className,style}:VolumeMeterProps){
  const id=useId(), reading=typeof level==="number"&&Number.isFinite(level)?{fraction:Math.max(0,Math.min(1,level))}:null, percent=reading?Math.round(reading.fraction*100):null;
  const orientation=variant==="color-horizontal" ? "horizontal" : variant==="color-vertical" ? "vertical" : undefined;
  const interactive=!!orientation && !!onLevelChange;
  const customFace:CSSProperties|undefined=faceColor!==undefined||faceImage!==undefined
    ? {backgroundColor:faceColor,backgroundImage:faceImage??"none",backgroundSize:"cover",backgroundPosition:"center",backgroundRepeat:"no-repeat",boxShadow:"none"} : undefined;
  return <figure className={["di-volume-meter",className].filter(Boolean).join(" ")} style={needleColor==null?style:({...style,"--di-vu-pointer":needleColor} as CSSProperties)} data-variant={variant} data-volume-theme={theme} data-volume-face={face}>
    <figcaption id={id}>{label}</figcaption>
    <div className="di-volume-meter-face" data-layered={faceContent!=null||undefined} style={customFace} role={reading&&!interactive?"meter":undefined} aria-labelledby={reading&&!interactive?id:undefined}
      aria-valuemin={reading&&!interactive?0:undefined} aria-valuemax={reading&&!interactive?100:undefined} aria-valuenow={!interactive?percent??undefined:undefined}
      aria-valuetext={reading&&!interactive?`${percent}%`:undefined}>
      {faceContent!=null && <div className="di-volume-face-content" aria-hidden="true"
        ref={node=>{if(node)node.inert=true}}>{faceContent}</div>}
      {orientation ? <div className="di-volume-color-rail" data-orientation={orientation}>
        {Array.from({length:20},(_,i)=><i key={i} aria-hidden="true" data-active={Math.floor((reading?.fraction??0)*20)>=i+1}
          data-zone={i>=17 ? "high" : i>=12 ? "mid" : "low"}/>)}
        {interactive && <input className="di-volume-color-input" type="range" min={0} max={1} step={.01}
          value={reading?.fraction??0} disabled={!reading} aria-labelledby={id} aria-orientation={orientation}
          aria-valuetext={percent===null ? "No reading" : percent+"%"}
          onChange={event=>onLevelChange?.(event.currentTarget.valueAsNumber)}/>}
      </div> : variant==="bar"?<span className="di-volume-bar" aria-hidden="true"><i style={{inlineSize:(percent??0)+"%"}}/></span>
      :variant==="segments"?<span className="di-volume-segments" aria-hidden="true">{Array.from({length:16},(_,i)=><i key={i} data-active={Math.floor((reading?.fraction??0)*16)>=i+1} data-peak={i>=13}/>)}</span>
      :variant==="tuner"?<div className="di-volume-tuner" aria-hidden="true">
        <div className="di-tuner-track">{Array.from({length:21},(_,i)=><span key={i} data-major={i%5===0}>{i%5===0?<small>{i*5}</small>:null}</span>)}
          {reading&&<i className="di-tuner-marker" style={{insetInlineStart:(percent??0)+"%"}}/>}
        </div>
      </div>
      :variant==="ham-radio"?<svg viewBox="0 0 240 54" className="di-ham-meter" aria-hidden="true" focusable="false">
        {Array.from({length:21},(_,i)=>{
          const x=14+i*10.6, major=i%4===0;
          return <g key={i}><line x1={x} y1={major?22:28} x2={x} y2="35"/>
            {major&&<text x={x} y="17" textAnchor="middle">{i*5}</text>}</g>;
        })}
        {reading&&<g className="di-ham-needle" transform={"translate("+(14+212*reading.fraction)+" 32)"}>
          <path d="M0 0L-2.2 4V22H2.2V4Z"/>
        </g>}
      </svg>
      :variant==="speedometer"?<svg viewBox="0 0 220 180" className="di-volume-speedometer" aria-hidden="true" focusable="false">
        <circle className="di-speedo-rim" cx="110" cy="90" r="86"/>
        <path className="di-volume-track" d="M54.85 145.15 A78 78 0 1 1 165.15 145.15"/>
        {Array.from({length:21},(_,i)=>{
          const angle=(-225+270*i/20)*Math.PI/180,major=i%5===0,x=(r:number)=>110+r*Math.cos(angle),y=(r:number)=>90+r*Math.sin(angle);
          return <g key={i} data-peak={i>=17||undefined}><line x1={x(major?69:73)} y1={y(major?69:73)} x2={x(78)} y2={y(78)}/>
            {major&&<text x={x(57)} y={y(57)} textAnchor="middle" dominantBaseline="central">{i*5}</text>}</g>;
        })}
        {reading&&<line className="di-volume-needle di-speedo-needle" x1="110" y1="90" x2="110" y2="23" style={{transform:`rotate(${-135+reading.fraction*270}deg)`}}/>}
        <circle className="di-volume-hub" cx="110" cy="90" r="6"/>
        <text className="di-speedo-label" x="110" y="148" textAnchor="middle">LEVEL</text>
      </svg>
      :<svg viewBox="0 0 220 119" aria-hidden="true" focusable="false">
        <path className="di-volume-track" d={arc}/>
        {Array.from({length:21},(_,i)=>{
          const ratio=i/20,major=i%5===0,start=mark(major?73:78,ratio),end=mark(84,ratio),l=mark(62,ratio);
          return <g key={i} data-peak={i>=17||undefined}><line x1={start.x} y1={start.y} x2={end.x} y2={end.y}/>
            {major&&<text x={l.x} y={l.y} textAnchor="middle" dominantBaseline="central">{i*5}</text>}</g>;
        })}
        {reading&&<line className="di-volume-needle" x1="110" y1="103" x2="110" y2="27"
          style={{transform:`rotate(${-56+reading.fraction*112}deg)`}}/>}
        <circle className="di-volume-hub" cx="110" cy="103" r="5"/>
      </svg>}
    </div>
    {showReading?<span className="di-volume-reading">{percent===null?"No reading":percent+"%"}</span>:percent===null?<span className="di-volume-reading">No reading</span>:null}
  </figure>;
}
