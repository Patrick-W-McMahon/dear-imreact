import {useId,type ReactNode} from "react";

export interface BreakdownSegment {
  readonly id:string;
  readonly label:string;
  readonly value:number;
  readonly color?:string;
}
export interface BreakdownBarProps {
  readonly label:string;
  readonly segments:readonly BreakdownSegment[];
  readonly formatValue?:(value:number)=>ReactNode;
  readonly showTotal?:boolean;
  /** Keep the segment and legend ordinals visible (default true). */
  readonly showSegmentNumbers?:boolean;
  readonly size?:"thin"|"regular"|"thick";
  readonly totalLabel?:string;
  readonly emptyMessage?:string;
  readonly className?:string;
}

const palette=["var(--di-breakdown-a,#3178bd)","var(--di-breakdown-b,#7954b4)","var(--di-breakdown-c,#198175)","var(--di-breakdown-d,#ac6929)","var(--di-breakdown-e,#a83c71)"];
const defaultFormat=new Intl.NumberFormat(undefined,{maximumFractionDigits:6});
/** A composition of measured values, not a progress indicator. */
export function BreakdownBar({label,segments,formatValue=(n)=>defaultFormat.format(n),showTotal=true,showSegmentNumbers=true,size="regular",totalLabel,
  emptyMessage="No measured amounts to display.",className}:BreakdownBarProps) {
  const heading=useId();
  const data=segments.map((s,i)=>({id:s.id,label:s.label,
    value:Number.isFinite(s.value)&&s.value>=0?Math.max(0,s.value):undefined,
    fill:s.color||palette[i%palette.length],number:i+1}));
  const largest=data.reduce((m,s)=>Math.max(m,s.value??0),0);
  // Divide first: the sum of finite large measurements may itself overflow.
  const relativeTotal=largest?data.reduce((a,s)=>a+(s.value??0)/largest,0):0;
  const total=data.reduce((a,s)=>a+(s.value??0),0);
  const measured=data.some(s=>s.value!==undefined);
  return <figure className={["di-breakdown",className].filter(Boolean).join(" ")} data-breakdown-size={size} aria-labelledby={heading}>
    <figcaption className="di-breakdown-title">
      <strong id={heading}>{label}</strong>
      {showTotal&&measured&&Number.isFinite(total)&&<span>{totalLabel??(data.some(s=>s.value===undefined)?"Measured total":"Total")}: <b>{formatValue(total)}</b></span>}
    </figcaption>
    <div className="di-breakdown-track" aria-hidden="true">
      {data.map(s=>{
        const weight=largest?(s.value??0)/largest:0;
        if(!(weight>0))return null;
        return <span className="di-breakdown-segment" key={s.id+":"+s.number} style={{flexGrow:weight,backgroundColor:s.fill}}>
          {showSegmentNumbers&&weight/relativeTotal>=.085&&<span className="di-breakdown-number">{s.number}</span>}
        </span>;
      })}
    </div>
    {!relativeTotal&&<p className="di-breakdown-empty">{emptyMessage}</p>}
    {!!data.length&&<ul className="di-breakdown-legend" aria-label="Breakdown values">
      {data.map(s=><li key={s.id+":"+s.number}>
        <span className="di-breakdown-legend-marker" aria-hidden="true"><span className="di-breakdown-swatch" style={{backgroundColor:s.fill}}/>{showSegmentNumbers&&s.number}</span>
        <span className="di-breakdown-label">{s.label}</span>
        <b className="di-breakdown-value">{s.value===undefined?"Unavailable":formatValue(s.value)}</b>
      </li>)}
    </ul>}
  </figure>;
}
