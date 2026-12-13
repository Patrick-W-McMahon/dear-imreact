import {useId,type CSSProperties} from "react";


export type VolumeMeterVariant="needle"|"bar"|"segments";
export interface VolumeMeterProps {
  /** A presentation-only level between 0 and 1. Null means unavailable, not silence. */
  level:number|null;
  label?:string;
  variant?:VolumeMeterVariant;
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
export function VolumeMeter({level,label="Voice level",variant="needle",showReading=true,className,style}:VolumeMeterProps){
  const id=useId(), reading=typeof level==="number"&&Number.isFinite(level)?{fraction:Math.max(0,Math.min(1,level))}:null, percent=reading?Math.round(reading.fraction*100):null;
  return <figure className={["di-volume-meter",className].filter(Boolean).join(" ")} style={style} data-variant={variant}>
    <figcaption id={id}>{label}</figcaption>
    <div className="di-volume-meter-face" role={reading?"meter":undefined} aria-labelledby={reading?id:undefined}
      aria-valuemin={reading?0:undefined} aria-valuemax={reading?100:undefined} aria-valuenow={percent??undefined}
      aria-valuetext={reading?`${percent}%`:undefined}>
      {variant==="bar"?<span className="di-volume-bar" aria-hidden="true"><i style={{inlineSize:(percent??0)+"%"}}/></span>
      :variant==="segments"?<span className="di-volume-segments" aria-hidden="true">{Array.from({length:16},(_,i)=><i key={i} data-active={Math.floor((reading?.fraction??0)*16)>=i+1} data-peak={i>=13}/>)}</span>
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
