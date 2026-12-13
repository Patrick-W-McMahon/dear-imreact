import {useId,useState} from "react";

export type BasicChartKind="bar"|"line";
export interface ChartDatum {label:string;value:number|null}
export interface BasicChartProps {
 data:readonly ChartDatum[];
 kind:BasicChartKind;
 title:string;
 description?:string;
 unit?:string;
 formatValue?:(value:number)=>string;
 className?:string;
}

export function chartGeometry(data:readonly ChartDatum[]){
 const values=data.map(({value})=>value!==null&&Number.isFinite(value)?value:null);
 let scale=0;
 for(const value of values)if(value!==null)scale=Math.max(scale,Math.abs(value));
 scale||=1;
 let max=0,min=0;
 const normalized=values.map(value=>{
  if(value===null)return null;
  const n=value/scale;max=Math.max(max,n);min=Math.min(min,n);return n;
 });
 if(max===min)max=1;
 const ticks=Array.from({length:5},(_,i)=>{
  const normalized=min+(max-min)*i/4;
  return {normalized,value:normalized*scale};
 });
 return {normalized,values,min,max,ticks};
}
const defaultFormat=new Intl.NumberFormat(undefined,{maximumSignificantDigits:5});
const defaultFormatLarge=new Intl.NumberFormat(undefined,{maximumSignificantDigits:3,notation:"compact"});
const formatNumber=(v:number)=>Math.abs(v)>=1e15?v.toExponential(2):Math.abs(v)>=100000?defaultFormatLarge.format(v):defaultFormat.format(v);

export function BasicChart({data,kind,title,description,unit,formatValue=formatNumber,className}:BasicChartProps){
 const id=useId(),[inspected,setInspected]=useState(0);
 const {normalized,values,min,max,ticks}=chartGeometry(data);
 const index=Math.max(0,Math.min(inspected,data.length-1));
 const valid=values.some(v=>v!==null);
 const size={w:560,h:260},left=68,right=14,top=14,bottom=44,w=size.w-left-right,h=size.h-top-bottom;
 const col=w/Math.max(1,data.length),px=(i:number)=>left+col*(i+.5),py=(v:number)=>top+(max-v)/(max-min)*h;
 const stride=Math.max(1,Math.ceil(data.length/6));
 const shownLabels=data.map(({label},i)=>({label,i})).filter(({i})=>i%stride===0);
 const truncate=(name:string)=>Array.from(name).length>11?Array.from(name).slice(0,10).join("")+"…":name;
 const text=(v:number|null)=>v===null?"No data":formatValue(v)+(unit?" "+unit:"");
 const line=normalized.map((v,i)=>v===null?"":(i&&normalized[i-1]!==null?"L":"M")+px(i)+" "+py(v)).join(" ");
 const caption=kind==="bar"?"Bar chart":"Line chart";
 return <figure className={["di-basic-chart",className].filter(Boolean).join(" ")} aria-labelledby={id+"-title"} data-kind={kind}>
  <figcaption><strong id={id+"-title"}>{title}</strong>{description&&<p>{description}</p>}</figcaption>
  {!valid?<p className="di-basic-chart-empty">No data to plot.</p>:<>
   <div className="di-basic-chart-plot" tabIndex={0} aria-label={caption+": scroll to see chart. Use Inspect point or Data table for values."} role="region">
    <svg viewBox={"0 0 "+size.w+" "+size.h} aria-hidden="true" focusable="false">
     {ticks.map(t=><g key={t.normalized} className="di-basic-chart-tick"><line x1={left} x2={size.w-right} y1={py(t.normalized)} y2={py(t.normalized)}/><text textAnchor="end" x={left-7} y={py(t.normalized)+4}>{formatValue(t.value)}</text></g>)}
     <line className="di-basic-chart-zero" x1={left} x2={size.w-right} y1={py(0)} y2={py(0)}/>
     {shownLabels.map(({i,label})=><text key={i} x={px(i)} y={size.h-20} textAnchor="middle">{truncate(label)}</text>)}
     {kind==="line"&&<path className="di-basic-chart-line" d={line}/>}
     {normalized.map((v,i)=>{
      if(v===null)return null;
      const common={key:i,"data-chart-point":i,"data-active":i===index,onClick:()=>setInspected(i)};
      return kind==="bar"?<rect {...common} x={px(i)-Math.min(28,col*.34)} y={Math.min(py(v),py(0))} width={Math.min(56,col*.68)} height={Math.max(1,Math.abs(py(v)-py(0)))}/>:<circle {...common} cx={px(i)} cy={py(v)} r={i===index?6:4}/>;
     })}
    </svg>
   </div>
   <div className="di-basic-chart-inspect">
    <label htmlFor={id+"-point"}>Inspect point</label>
    <select id={id+"-point"} value={index} onChange={event=>setInspected(Number(event.currentTarget.value))}>
     {data.map(({label},i)=><option key={i} value={i}>{label}</option>)}
    </select>
    <output aria-live="polite">{data[index].label}: {text(values[index])}</output>
   </div>
  </>}
  {data.length>0&&<details><summary>Data table ({data.length} {data.length===1?"point":"points"})</summary>
   <table><thead><tr><th scope="col">Category</th><th scope="col">{unit?"Value ("+unit+")":"Value"}</th></tr></thead>
    <tbody>{data.map(({label},i)=><tr key={i}><th scope="row">{label}</th><td>{values[i]===null?"No data":formatValue(values[i] as number)}</td></tr>)}</tbody></table>
  </details>}
 </figure>;
}
