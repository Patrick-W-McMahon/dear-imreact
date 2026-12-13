import {useId,useState} from "react";

export type SeriesChartKind="bar"|"line"|"area";
export interface ChartSeries {id:string;label:string;values:readonly (number|null)[]}
export interface SeriesChartProps {
 kind:SeriesChartKind;title:string;description?:string;categories:readonly string[];
 series:readonly ChartSeries[];categoryLabel?:string;valueLabel?:string;
 orientation?:"vertical"|"horizontal"; arrangement?:"grouped"|"stacked";
 formatValue?:(value:number)=>string;
}
const number=new Intl.NumberFormat(undefined,{maximumSignificantDigits:4});
const defaultFormat=(v:number)=>Math.abs(v)>=1e7?v.toExponential(2):number.format(v);
const isNumber=(v:number|null|undefined):v is number=>typeof v==="number"&&Number.isFinite(v);
const palette=(i:number)=>"var(--di-chart-series-"+(i%6+1)+", var(--disc-"+(i%6+1)+"))";

export function buildSeriesPlot(categories:readonly string[],series:readonly ChartSeries[],stacked=false){
 const values=series.map(({values})=>categories.map((_,i)=>isNumber(values[i])?values[i]!:null));
 let scale=0;
 for(const row of values)for(const v of row)if(v!==null)scale=Math.max(scale,Math.abs(v));
 scale||=1;
 let min=0,max=0;
 const positive=categories.map(()=>0),negative=categories.map(()=>0);
 const marks=values.map(row=>row.map((value,i)=>{
  if(value===null)return null;
  const normalized=value/scale,bucket=normalized<0?negative:positive;
  const from=stacked?bucket[i]:0,to=from+normalized;
  if(stacked)bucket[i]=to;
  min=Math.min(min,from,to);max=Math.max(max,from,to);
  return {value,from,to};
 }));
 if(min===max)max=1;
 const desired=(max-min)/5,base=10**Math.floor(Math.log10(desired));
 const step=([1,2,2.5,5,10].find(x=>x>=desired/base)??10)*base;
 const floor=Math.floor(min/step),ceil=Math.ceil(max/step);
 const ticks=Array.from({length:ceil-floor+1},(_,i)=>(floor+i)*step);
 return {marks,values,scale,min:floor*step,max:ceil*step,ticks};
}

/** Connected runs, so missing observations never become zero or bridge a gap. */
export function columnRuns<T>(values:readonly (T|null)[]){
 const runs:Array<Array<{i:number;value:T}>>=[];
 let current:Array<{i:number;value:T}>=[];
 for(const [i,value] of values.entries()){
  if(value===null){if(current.length)runs.push(current);current=[];}
  else current.push({i,value});
 }
 if(current.length)runs.push(current);
 return runs;
}
export function SeriesChart({kind,title,description,categories,series,categoryLabel="Category",valueLabel="Value",orientation="vertical",arrangement="grouped",formatValue=defaultFormat}:SeriesChartProps){
 const id=useId(),[selected,setSelected]=useState(0);
 const index=Math.max(0,Math.min(categories.length-1,selected));
 const horizontal=kind==="bar"&&orientation==="horizontal",stacked=kind==="bar"&&arrangement==="stacked";
 const {marks,values,scale,min,max,ticks}=buildSeriesPlot(categories,series,stacked);
 const draw=marks.some(row=>row.some(v=>v!==null));
 const chartWidth=620,chartHeight=horizontal?Math.max(248,90+categories.length*33):292;
 const left=horizontal?132:76,top=14,right=32,bottom=62;
 const w=chartWidth-left-right,h=chartHeight-top-bottom;
 const extent=horizontal?h:w,slot=extent/Math.max(1,categories.length);
 const level=(v:number)=>horizontal?left+(v-min)/(max-min)*w:top+(max-v)/(max-min)*h;
 const across=(i:number)=>(horizontal?top:left)+(i+.5)*slot;
 const zero=level(0),stride=horizontal?1:Math.max(1,Math.ceil(categories.length/7));
 const truncate=(value:string,maxLength:number)=>Array.from(value).length>maxLength?Array.from(value).slice(0,maxLength-1).join("")+"…":value;
 const tickValue=(tick:number)=>{
  if(tick===0)return "0";
  const v=tick*scale;
  if(Number.isFinite(v))return formatValue(v);
  const order=Math.log10(Math.abs(tick))+Math.log10(scale),power=Math.floor(order);
  return (tick<0?"−":"")+(10**(order-power)).toFixed(1)+"e"+power;
 };
 const display=(v:number|null)=>v===null?"No data":formatValue(v);
 const label=kind==="bar"?(stacked?"Stacked ":"")+(horizontal?"horizontal bar":"vertical bar"):kind;
 return <figure className="di-basic-chart di-series-chart" aria-labelledby={id+"-title"} data-kind={kind} data-orientation={horizontal?"horizontal":"vertical"} data-arrangement={kind==="bar"?arrangement:undefined}>
  <figcaption><strong id={id+"-title"}>{title}</strong>{description&&<p>{description}</p>}</figcaption>
  {series.length>0&&<ul className="di-chart-legend" aria-label="Series legend">
   {series.map((item,i)=><li key={item.id}><span style={{background:palette(i)}} aria-hidden="true"/>{item.label}</li>)}
  </ul>}
  {draw?<div className="di-basic-chart-plot" tabIndex={0} aria-label={label+" chart. Use Inspect point or the data table for exact values."} role="region">
   <svg viewBox={"0 0 "+chartWidth+" "+chartHeight} aria-hidden="true" focusable="false">
    {ticks.map(t=>{
     const p=level(t);
     return <g key={t} className={t===0?"di-series-zero":"di-basic-chart-tick"}>
      <line x1={horizontal?p:left} x2={horizontal?p:left+w} y1={horizontal?top:p} y2={horizontal?top+h:p}/>
      <text x={horizontal?p:left-10} y={horizontal?chartHeight-39:p+4} textAnchor={horizontal?"middle":"end"}>{tickValue(t)}</text>
     </g>;
    })}
    {categories.map((name,i)=>i%stride===0&&<text key={i} x={horizontal?left-10:across(i)} y={horizontal?across(i)+4:chartHeight-39} textAnchor={horizontal?"end":"middle"}>{truncate(name,horizontal?17:10)}</text>)}
    <text className="di-series-axis-title" x={left+w/2} y={chartHeight-14} textAnchor="middle">{horizontal?valueLabel:categoryLabel}</text>
    <text className="di-series-axis-title" x={14} y={top+h/2} textAnchor="middle" transform={"rotate(-90 14 "+(top+h/2)+")"}>{horizontal?categoryLabel:valueLabel}</text>
    {kind==="bar"?marks.map((row,j)=>row.map((v,i)=>{
     if(v===null)return null;
     const cluster=Math.min(slot*.76,stacked?34:140),thickness=stacked?cluster:cluster/Math.max(1,series.length);
     const cross=across(i)-cluster/2+(stacked?0:j*thickness),start=Math.min(level(v.from),level(v.to)),length=Math.max(1,Math.abs(level(v.from)-level(v.to)));
     const breadth=Math.max(.75,thickness-(stacked?0:Math.min(thickness*.14,2)));
     return <rect key={j+":"+i} x={horizontal?start:cross} y={horizontal?cross:start} width={horizontal?length:breadth} height={horizontal?breadth:length}
      aria-hidden="true" style={{fill:palette(j)}} data-chart-point={i} data-active={index===i} onClick={()=>setSelected(i)}/>;
    })):marks.map((row,j)=><g key={series[j].id} style={{"--disc-paint":palette(j)} as React.CSSProperties}>
     {columnRuns(row).map((run,b)=>{
      const first=run[0].i,last=run[run.length-1].i;
      const line=run.map(({i,value},k)=>(k?"L":"M")+across(i)+" "+level(value.to)).join(" ");
      return <g key={b}>
       {kind==="area"&&run.length>1&&<path className="di-series-area" d={line+" L"+across(last)+" "+zero+" L"+across(first)+" "+zero+" Z"}/>}
       <path className="di-series-line" d={line}/>
       {run.map(({i,value})=><circle key={i} data-chart-point={i} data-active={index===i} cx={across(i)} cy={level(value.to)} r={index===i?5:3.2} onClick={()=>setSelected(i)}/>)}
      </g>;
     })}
    </g>)}
   </svg>
  </div>:<p>No data to plot.</p>}
  {categories.length>0&&<>
   <div className="di-basic-chart-inspect">
    <label htmlFor={id+"-point"}>Inspect point</label>
    <select id={id+"-point"} value={index} onChange={event=>setSelected(Number(event.currentTarget.value))}>
     {categories.map((name,i)=><option key={i} value={i}>{name}</option>)}
    </select>
    <output aria-live="polite">{categories[index]}: {series.map((item,i)=>item.label+" "+display(values[i][index])).join("; ")||"No data"}</output>
   </div>
   <details><summary>Data table ({categories.length} {categories.length===1?"point":"points"})</summary>
    <div className="di-chart-table-scroll"><table>
     <caption>{valueLabel} by {categoryLabel.toLocaleLowerCase()}</caption>
     <thead><tr><th scope="col">{categoryLabel}</th>{series.map(item=><th key={item.id} scope="col">{item.label}</th>)}</tr></thead>
     <tbody>{categories.map((name,i)=><tr key={i}><th scope="row">{name}</th>{series.map((item,j)=><td key={item.id}>{display(values[j][i])}</td>)}</tr>)}</tbody>
    </table></div>
   </details>
  </>}
 </figure>;
}
