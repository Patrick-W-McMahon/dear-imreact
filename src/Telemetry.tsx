import {useId,type ReactNode} from "react";

export type TelemetryStatus="normal"|"warning"|"critical"|"unknown";
export type TelemetryGaugeVariant="arc"|"radial"|"bar"|"segmented";
export interface TelemetryGaugeProps {
 variant?:TelemetryGaugeVariant;
 label:string;value:number|null;min?:number;max?:number;unit?:string;
 status?:TelemetryStatus;description?:string;formatValue?:(value:number)=>string;
}
const fmt=new Intl.NumberFormat(undefined,{maximumFractionDigits:1});
const pretty=(v:number)=>fmt.format(v);
export function normalizeGauge(value:number|null,min:number,max:number){
 if(value===null||![value,min,max].every(Number.isFinite)||max<=min)return null;
 const scale=Math.max(Math.abs(min),Math.abs(max))||1;
 const clamped=Math.min(max,Math.max(min,value));
 const span=max-min;
 const fraction=Number.isFinite(span)?(clamped-min)/span:(clamped/scale-min/scale)/(max/scale-min/scale);
 return {clamped,fraction:Math.max(0,Math.min(1,fraction)),outside:value!==clamped};
}
const statusName:Record<TelemetryStatus,string>={normal:"Normal",warning:"Warning",critical:"Critical",unknown:"Status unknown"};
export function TelemetryGauge({label,value,min=0,max=100,unit="",status="unknown",description,formatValue=pretty,variant="arc"}:TelemetryGaugeProps){
 const id=useId(),sample=normalizeGauge(value,min,max),reading=sample?formatValue(value!)+(unit?" "+unit:""):"Unavailable";
 const fill=(sample?.fraction??0)*100;
 const track="M20 96a80 80 0 0 1 160 0";
 return <figure className="di-telemetry-gauge" data-variant={variant} data-status={sample?status:"unknown"}>
  <figcaption id={id}>{label}</figcaption>
  <div className="di-telemetry-face" role={sample?"meter":undefined} aria-labelledby={sample?id:undefined}
   aria-valuemin={sample?min:undefined} aria-valuemax={sample?max:undefined} aria-valuenow={sample?.clamped}
   aria-valuetext={sample?reading+(status!=="unknown"?", "+statusName[status]:"")+(sample.outside?", outside display range":""):undefined}>
   {variant==="radial"?<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">
    <circle className="di-gauge-track" cx="50" cy="50" r="42" pathLength="100"/>
    {fill>0&&<circle className="di-gauge-mark" cx="50" cy="50" r="42" pathLength="100" transform="rotate(-90 50 50)" strokeDasharray={fill+" 100"}/>} </svg>
   :variant==="bar"?<span className="di-gauge-bar" aria-hidden="true"><i style={{inlineSize:fill+"%"}}/></span>
   :variant==="segmented"?<span className="di-gauge-segments" aria-hidden="true">{Array.from({length:10},(_,i)=>
    <span key={i}><i style={{inlineSize:Math.max(0,Math.min(100,fill*10-i*100))+"%"}}/></span>)}</span>
   :<svg viewBox="0 0 200 110" aria-hidden="true" focusable="false">
    <path className="di-gauge-track" pathLength="100" d={track}/>
    {fill>0&&<path className="di-gauge-mark" pathLength="100" strokeDasharray={fill+" 100"} d={track}/>} </svg>}
   <strong>{reading}</strong>
  </div>
  <span className="di-gauge-status">{sample?statusName[status]:"No reading"}{sample?.outside?" ┬╖ Outside display range":""}</span>
  {description&&<p>{description}</p>}
 </figure>;
}
export type ModelFeatureState="supported"|"unsupported"|"unverified";
export interface ModelCapability {id:string;label:string;state:ModelFeatureState}
export interface ModelCapabilityCardProps {
 name:string;provider?:string;placement?:"local"|"cloud";description?:string;
 capabilities:readonly ModelCapability[];actions?:ReactNode;
}
const featureNames:Record<ModelFeatureState,string>={supported:"Supported",unsupported:"Not supported",unverified:"Not verified"};
const glyph:Record<ModelFeatureState,string>={supported:"Γ£ô",unsupported:"ΓêÆ",unverified:"?"};
export function ModelCapabilityCard({name,provider,placement,description,capabilities,actions}:ModelCapabilityCardProps){
 const id=useId();
 return <section className="di-model-capability-card" aria-labelledby={id}>
  <header><div><strong id={id}>{name}</strong>{provider&&<small>{provider}</small>}</div>
   {placement&&<span className="di-model-placement">{placement==="local"?"Local":"Cloud"}</span>}
  </header>
  {description&&<p>{description}</p>}
  {capabilities.length?<ul aria-label="Model capabilities">{capabilities.map(feature=><li key={feature.id} data-state={feature.state}>
   <span>{feature.label}</span><span className="di-model-feature-state"><i aria-hidden="true">{glyph[feature.state]}</i> {featureNames[feature.state]}</span>
  </li>)}</ul>:<p>No verified capability information.</p>}
  {actions!=null&&<footer>{actions}</footer>}
 </section>;
}
