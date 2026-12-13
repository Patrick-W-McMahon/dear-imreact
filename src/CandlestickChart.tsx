import {useId,useState} from "react";

export interface OhlcValues {open:number;high:number;low:number;close:number}
export interface CandlestickDatum {label:string;ohlc:OhlcValues|null}
export interface CandlestickChartProps {
 data:readonly CandlestickDatum[];title:string;description?:string;
 categoryLabel?:string;valueLabel?:string;formatValue?:(value:number)=>string;
}

export function classifyOhlc(value:OhlcValues|null){
 if(value===null)return "missing" as const;
 const {open,high,low,close}=value;
 if(![open,high,low,close].every(Number.isFinite)||high<Math.max(open,close)||low>Math.min(open,close))return "invalid" as const;
 return close>open?"up" as const:close<open?"down" as const:"flat" as const;
}

const labels={up:"Closed higher",down:"Closed lower",flat:"Open and close equal",missing:"No data",invalid:"Invalid OHLC, not plotted"};
const nf=new Intl.NumberFormat(undefined,{maximumSignificantDigits:5});
const pretty=(v:number)=>Math.abs(v)>=1e9?v.toExponential(2):nf.format(v);
export function candlestickDomain(data:readonly CandlestickDatum[]){
 const valid=data.filter(({ohlc})=>ohlc!==null&&["up","down","flat"].includes(classifyOhlc(ohlc)));
 let min=Infinity,max=-Infinity;
 for(const {ohlc} of valid){min=Math.min(min,ohlc!.low);max=Math.max(max,ohlc!.high);}
 if(!valid.length)return {scale:1,min:0,max:1,valid:false};
 const scale=Math.max(Math.abs(min),Math.abs(max))||1;
 const lo=min/scale,hi=max/scale;
 const margin=hi===lo?.08:Math.max((hi-lo)*.09,8*Number.EPSILON);
 return {scale,min:Math.max(-Number.MAX_VALUE/scale,lo-margin),max:Math.min(Number.MAX_VALUE/scale,hi+margin),valid:true};
}
export function CandlestickChart({data,title,description,categoryLabel="Period",valueLabel="Price",formatValue=pretty}:CandlestickChartProps){
 const id=useId(),[inspected,setInspected]=useState(0),[hovered,setHovered]=useState<number|null>(null);
 const index=Math.max(0,Math.min(inspected,data.length-1));
 const hoverIndex=hovered!==null&&hovered<data.length?hovered:null;
 const domain=candlestickDomain(data);
 const geometry={width:620,height:286,left:78,right:24,top:16,bottom:60};
 const w=geometry.width-geometry.left-geometry.right,h=geometry.height-geometry.top-geometry.bottom;
 const band=w/Math.max(1,data.length);
 const center=(i:number)=>geometry.left+band*(i+.5);
 const height=(v:number)=>geometry.top+(domain.max-v)/(domain.max-domain.min)*h;
 const ticks=Array.from({length:5},(_,i)=>domain.min+(domain.max-domain.min)*i/4);
 const stride=Math.max(1,Math.ceil(data.length/7));
 const rows=data.map(d=>({...d,direction:classifyOhlc(d.ohlc)}));
 const hasCandle=(i:number)=>rows[i].direction!=="missing"&&rows[i].direction!=="invalid";
 const describe=(i:number)=>{
  const {label,ohlc,direction}=rows[i];
  return hasCandle(i)&&ohlc?label+": Open "+formatValue(ohlc.open)+", High "+formatValue(ohlc.high)+", Low "+formatValue(ohlc.low)+", Close "+formatValue(ohlc.close)+". "+labels[direction]+".":label+": "+labels[direction]+".";
 };
 const tickLabel=(normalized:number)=>formatValue(Math.max(-Number.MAX_VALUE,Math.min(Number.MAX_VALUE,normalized*domain.scale)));
 return <figure className="di-basic-chart di-candlestick-chart" aria-labelledby={id+"-title"}>
  <figcaption><strong id={id+"-title"}>{title}</strong>{description&&<p>{description}</p>}</figcaption>
  <ul className="di-chart-legend" aria-label="Candle key">
   <li><i className="di-candle-key" data-direction="up" aria-hidden="true"/>Higher close, hollow</li>
   <li><i className="di-candle-key" data-direction="down" aria-hidden="true"/>Lower close, solid</li>
   <li><i className="di-candle-key" data-direction="flat" aria-hidden="true"/>Unchanged, dash</li>
  </ul>
  {domain.valid?<div className="di-candlestick-stage">
   <div className="di-basic-chart-plot" tabIndex={0} aria-label="Candlestick plot. Use Inspect candle or the data table for exact OHLC values." role="region">
    <svg viewBox={"0 0 "+geometry.width+" "+geometry.height} aria-hidden="true" focusable="false">
     {ticks.map((v,i)=><g key={i} className="di-basic-chart-tick">
      <line x1={geometry.left} x2={geometry.width-geometry.right} y1={height(v)} y2={height(v)}/>
      <text x={geometry.left-9} y={height(v)+4} textAnchor="end">{tickLabel(v)}</text>
     </g>)}
     {rows.map(({label,ohlc,direction},i)=>{
      const x=center(i),body=Math.min(24,band*.6),active=i===index||i===hoverIndex;
      const shortLabel=Array.from(label).length>10?Array.from(label).slice(0,9).join("")+"…":label;
      return <g key={i} data-candle={i} data-direction={direction} data-active={active}>
       {active&&<rect className="di-candle-active" x={x-band/2} y={geometry.top} width={band} height={h}/>}
       {i%stride===0&&<text x={x} y={geometry.height-36} textAnchor="middle">{shortLabel}</text>}
       {hasCandle(i)&&ohlc&&<>
        <line className="di-candle-wick" x1={x} x2={x} y1={height(ohlc.high/domain.scale)} y2={height(ohlc.low/domain.scale)}/>
        {direction==="flat"?<line className="di-candle-flat" x1={x-body/2} x2={x+body/2} y1={height(ohlc.open/domain.scale)} y2={height(ohlc.open/domain.scale)}/>:
         <rect className="di-candle-body" x={x-body/2} width={body} y={height(Math.max(ohlc.open,ohlc.close)/domain.scale)} height={Math.max(1,Math.abs(height(ohlc.open/domain.scale)-height(ohlc.close/domain.scale)))}/>}
       </>}
       <rect className="di-candle-hit" x={x-band/2} y={geometry.top} width={band} height={h} onPointerEnter={()=>setHovered(i)} onPointerLeave={()=>setHovered(null)} onClick={()=>setInspected(i)}/>
      </g>;
     })}
     <text className="di-candle-axis" x={geometry.left+w/2} y={geometry.height-12} textAnchor="middle">{categoryLabel}</text>
     <text className="di-candle-axis" x={14} y={geometry.top+h/2} textAnchor="middle" transform={"rotate(-90 14 "+(geometry.top+h/2)+")"}>{valueLabel}</text>
    </svg>
   </div>
   {hoverIndex!==null&&<div className="di-candle-tooltip" aria-hidden="true">{describe(hoverIndex)}</div>}
  </div>:<p>No valid candlestick data to plot.</p>}
  {rows.length>0&&<>
   <div className="di-basic-chart-inspect">
    <label htmlFor={id+"-point"}>Inspect candle</label>
    <select id={id+"-point"} value={index} onChange={event=>{setHovered(null);setInspected(Number(event.currentTarget.value));}}>
     {rows.map(({label},i)=><option key={i} value={i}>{label}</option>)}
    </select>
    <output aria-live="polite">{describe(index)}</output>
   </div>
   <details><summary>Data table ({rows.length} {rows.length===1?"point":"points"})</summary>
    <div className="di-chart-table-scroll"><table>
     <caption>{valueLabel} by {categoryLabel.toLowerCase()}</caption>
     <thead><tr><th scope="col">{categoryLabel}</th>{["Open","High","Low","Close","Result"].map(v=><th key={v} scope="col">{v}</th>)}</tr></thead>
     <tbody>{rows.map(({label,ohlc,direction},i)=><tr key={i}><th scope="row">{label}</th>
      {(["open","high","low","close"] as const).map(key=><td key={key}>{ohlc&&Number.isFinite(ohlc[key])?formatValue(ohlc[key]):"—"}</td>)}
      <td>{labels[direction]}</td>
     </tr>)}</tbody>
    </table></div>
   </details>
  </>}
 </figure>;
}
