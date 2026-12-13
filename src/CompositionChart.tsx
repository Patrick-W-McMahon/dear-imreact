import {useId,useState,type ReactNode} from "react";
import {chartGeometry,type ChartDatum} from "./BasicChart.js";

export interface CompositionChartProps {
 kind:"pie"|"donut"; title:string; description?:string; data:readonly ChartDatum[]; unit?:string;
}
export interface BubbleDatum {label:string; x:number; y:number; size:number; category?:string}
export interface BubbleChartProps {
 title:string; description?:string; data:readonly BubbleDatum[];
 xLabel:string; yLabel:string; sizeLabel:string;
}
const number=new Intl.NumberFormat(undefined,{maximumSignificantDigits:4});
const percent=new Intl.NumberFormat(undefined,{style:"percent",maximumFractionDigits:1});
const format=(v:number)=>Math.abs(v)>=1e10?v.toExponential(2):number.format(v);
const positive=(v:number|null):v is number=>v!==null&&Number.isFinite(v)&&v>0;

export function compositionShares(data:readonly ChartDatum[]){
 let max=0;
 for(const {value} of data)if(positive(value))max=Math.max(max,value);
 const normalized=data.map(({value})=>positive(value)?value/max:0);
 const sum=normalized.reduce((a,b)=>a+b,0);
 return normalized.map(value=>sum?value/sum:0);
}

function polar(radius:number,angle:number){return [160+radius*Math.cos(angle),115+radius*Math.sin(angle)].join(" ");}
function sector(start:number,end:number,inside:number){
 const full=end-start>=2*Math.PI-1e-12,large=end-start>Math.PI?1:0;
 const ring=(r:number,reverse:number)=>full?
  "A "+r+" "+r+" 0 1 "+reverse+" "+polar(r,start+Math.PI)+" A "+r+" "+r+" 0 1 "+reverse+" "+polar(r,start):
  "A "+r+" "+r+" 0 "+large+" "+reverse+" "+polar(r,reverse?end:start);
 const outer="M "+polar(94,start)+" "+ring(94,1);
 if(full)return outer+" Z"+(inside?" M "+polar(inside,start)+" "+ring(inside,0)+" Z":"");
 if(!inside)return outer+" L 160 115 Z";
 return outer+" L "+polar(inside,full?start:end)+" "+ring(inside,0)+" Z";
}
function chartColor(i:number){return "var(--di-chart-series-"+(i%6+1)+", var(--dicx-series-"+(i%6+1)+"))";}
function useInspection(length:number){
 const id=useId(),[inspected,setInspected]=useState(0);
 return {id,index:Math.max(0,Math.min(length-1,inspected)),setInspected};
}
function Inspect({id,index,labels,children,onInspect}:{id:string;index:number;labels:readonly string[];children:ReactNode;onInspect:(next:number)=>void}){
 return <div className="di-basic-chart-inspect">
  <label htmlFor={id}>Inspect point</label>
  <select id={id} value={index} onChange={event=>onInspect(Number(event.currentTarget.value))}>
   {labels.map((label,i)=><option key={i} value={i}>{label}</option>)}
  </select><output aria-live="polite">{children}</output>
 </div>;
}
function Table({headers,rows}:{headers:readonly string[];rows:readonly (readonly string[])[]}){
 return <details><summary>Data table ({rows.length} {rows.length===1?"point":"points"})</summary>
  <div className="di-chart-table-scroll"><table>
   <thead><tr>{headers.map((header,i)=><th scope="col" key={i}>{header}</th>)}</tr></thead>
   <tbody>{rows.map(([label,...cells],i)=><tr key={i}><th scope="row">{label}</th>{cells.map((cell,j)=><td key={j}>{cell}</td>)}</tr>)}</tbody>
  </table></div>
 </details>;
}
export function CompositionChart({kind,title,description,data,unit}:CompositionChartProps){
 const {id,index,setInspected}=useInspection(data.length);
 const shares=compositionShares(data), valid=shares.some(v=>v>0);
 let angle=-Math.PI/2;
 const value=(v:number|null)=>v!==null&&Number.isFinite(v)?format(v)+(unit?" "+unit:""):"No data";
 return <figure className="di-basic-chart di-composition-chart" aria-labelledby={id+"-title"} data-kind={kind}>
  <figcaption><strong id={id+"-title"}>{title}</strong>{description&&<p>{description}</p>}</figcaption>
  {valid?<div className="di-basic-chart-plot">
   <svg viewBox="0 0 320 230" aria-hidden="true" focusable="false">
    {shares.map((share,i)=>{
     if(!share)return null;
     const from=angle;angle+=share*2*Math.PI;
     return <path key={i} className="di-composition-slice" style={{fill:chartColor(i)}} fillRule="evenodd" data-chart-point={i} data-active={index===i} d={sector(from,angle,kind==="donut"?56:0)} onClick={()=>setInspected(i)}/>;
    })}
    {kind==="donut"&&<text className="di-donut-label" textAnchor="middle" x="160" y="121">{shares[index]>0?percent.format(shares[index]):"—"}</text>}
   </svg>
  </div>:<p>No positive values to plot.</p>}
  {data.length>0&&<>
   {valid&&<ul className="di-chart-legend" aria-label="Slice legend">
    {data.map(({label},i)=>shares[i]>0&&<li key={i}><span style={{background:chartColor(i)}} aria-hidden="true"/>{label}: {percent.format(shares[i])}</li>)}
   </ul>}
   <Inspect id={id+"-inspect"} labels={data.map(d=>d.label)} index={index} onInspect={setInspected}>
    {data[index].label}: {value(data[index].value)}{shares[index]>0?" ("+percent.format(shares[index])+")":" (not plotted)"}
   </Inspect>
   <Table headers={["Category",unit?"Value ("+unit+")":"Value","Share"]} rows={data.map(({label,value:v},i)=>[label,value(v),shares[i]>0?percent.format(shares[i]):"Not plotted"])}/>
  </>}
 </figure>;
}

export function bubbleRadius(size:number,maximum:number){
 return positive(size)&&positive(maximum)?28*Math.sqrt(Math.min(1,size/maximum)):0;
}
export function BubbleChart({title,description,data,xLabel,yLabel,sizeLabel}:BubbleChartProps){
 const {id,index,setInspected}=useInspection(data.length);
 const drawable=data.map(d=>Number.isFinite(d.x)&&Number.isFinite(d.y)&&positive(d.size));
 const x=chartGeometry(data.map(({label,x},i)=>({label,value:drawable[i]?x:null})));
 const y=chartGeometry(data.map(({label,y},i)=>({label,value:drawable[i]?y:null})));
 let maximum=0;
 const categories=new Map<string,number>();
 data.forEach(({size,category},i)=>{if(drawable[i]){
  maximum=Math.max(maximum,size);const key=category||"Uncategorized";if(!categories.has(key))categories.set(key,categories.size);
 }});
 const left=72,top=40,width=468,height=164;
 const px=(v:number)=>left+(v-x.min)/(x.max-x.min)*width;
 const py=(v:number)=>top+(y.max-v)/(y.max-y.min)*height;
 const numeric=(value:number)=>Number.isFinite(value)?format(value):"No data";
 return <figure className="di-basic-chart di-composition-chart" aria-labelledby={id+"-title"} data-kind="bubble">
  <figcaption><strong id={id+"-title"}>{title}</strong>{description&&<p>{description}</p>}
   <p>Horizontal: {xLabel}. Vertical: {yLabel}. Circle area: {sizeLabel}.</p></figcaption>
  {maximum>0?<div className="di-basic-chart-plot" tabIndex={0} aria-label="Bubble chart. Use Inspect point or Data table for values." role="region">
   <svg viewBox="0 0 570 250" aria-hidden="true" focusable="false">
    {x.ticks.map(t=><g key={t.normalized} className="di-basic-chart-tick"><line x1={px(t.normalized)} x2={px(t.normalized)} y1={top} y2={top+height}/><text textAnchor="middle" x={px(t.normalized)} y={246}>{format(t.value)}</text></g>)}
    {y.ticks.map(t=><g key={t.normalized} className="di-basic-chart-tick"><line x1={left} x2={left+width} y1={py(t.normalized)} y2={py(t.normalized)}/><text textAnchor="end" x={left-7} y={py(t.normalized)+4}>{format(t.value)}</text></g>)}
    {data.map((d,i)=>({d,i})).filter(({i})=>drawable[i]).sort((a,b)=>b.d.size-a.d.size).map(({d,i})=>
     <circle key={i} data-chart-point={i} data-active={index===i} style={{fill:chartColor(categories.get(d.category||"Uncategorized")??0)}}
      cx={px(x.normalized[i]!)} cy={py(y.normalized[i]!)} r={bubbleRadius(d.size,maximum)} onClick={()=>setInspected(i)}/>)}
   </svg>
  </div>:<p>No bubbles with valid coordinates and positive sizes.</p>}
  {categories.size>0&&<ul className="di-chart-legend" aria-label="Bubble categories">
   {[...categories].map(([label,i])=><li key={label}><span aria-hidden="true" style={{background:chartColor(i)}}/>{label}</li>)}
  </ul>}
  {data.length>0&&<>
   <Inspect id={id+"-inspect"} index={index} labels={data.map(d=>d.label)} onInspect={setInspected}>
    {data[index].label}: {xLabel} {numeric(data[index].x)}, {yLabel} {numeric(data[index].y)}, {sizeLabel} {numeric(data[index].size)}{data[index].category?", "+data[index].category:""}{!drawable[index]?" (not plotted)":""}
   </Inspect>
   <Table headers={["Point",xLabel,yLabel,sizeLabel,"Category","Plot"]} rows={data.map((d,i)=>[d.label,numeric(d.x),numeric(d.y),numeric(d.size),d.category||"Uncategorized",drawable[i]?"Shown":"Not plotted"])}/>
  </>}
 </figure>;
}
