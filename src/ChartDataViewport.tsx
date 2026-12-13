import {useState,type KeyboardEvent} from "react";
import {SpreadsheetViewport,type SpreadsheetAddress} from "./SpreadsheetViewport.js";

interface ChartDataViewportProps {
 label:string;
 caption?:string;
 categoryHeader:string;
 headers:readonly string[];
 rowCount:number;
 rowLabel:(row:number)=>string;
 displayValue:(row:number,column:number)=>string;
}
const rowHeight=28, rowHeaderWidth=144, columnWidth=116;
const clamp=(n:number,lo:number,hi:number)=>Math.min(Math.max(lo,n),hi);

/** Inspect chart values with the shared, read-only scrolling grid. */
export function ChartDataViewport({label,caption,categoryHeader,headers,rowCount,rowLabel,displayValue}:ChartDataViewportProps) {
 const [position,setPosition]=useState<SpreadsheetAddress>({row:0,column:-1});
 const active={row:clamp(position.row,0,rowCount-1),column:clamp(position.column,-1,headers.length-1)};
 function navigate(event:KeyboardEvent<HTMLDivElement>) {
  if(event.altKey||event.shiftKey||event.metaKey||!rowCount)return;
  const host=event.currentTarget, page=Math.max(1,Math.floor(host.clientHeight/rowHeight)-1);
  let {row,column}=active;
  switch(event.key){
   case "ArrowUp":row--;break;
   case "ArrowDown":row++;break;
   case "ArrowLeft":column--;break;
   case "ArrowRight":column++;break;
   case "PageUp":row-=page;break;
   case "PageDown":row+=page;break;
   case "Home":column=-1;if(event.ctrlKey)row=0;break;
   case "End":column=headers.length-1;if(event.ctrlKey)row=rowCount-1;break;
   default:return;
  }
  if(event.ctrlKey&&event.key!=="Home"&&event.key!=="End")return;
  event.preventDefault();
  row=clamp(row,0,rowCount-1);
  column=clamp(column,-1,headers.length-1);
  const top=(row+1)*rowHeight, bottom=top+rowHeight;
  if(top<host.scrollTop+rowHeight)host.scrollTop=top-rowHeight;
  else if(bottom>host.scrollTop+host.clientHeight)host.scrollTop=bottom-host.clientHeight;
  if(column<0)host.scrollLeft=0;
  else {
   const left=rowHeaderWidth+column*columnWidth, right=left+columnWidth;
   if(left<host.scrollLeft+rowHeaderWidth)host.scrollLeft=left-rowHeaderWidth;
   else if(right>host.scrollLeft+host.clientWidth)host.scrollLeft=right-host.clientWidth;
  }
  setPosition({row,column});
 }
 return <details className="di-chart-data"><summary>Data table ({rowCount} {rowCount===1?"point":"points"})</summary>
  {caption&&<div className="di-chart-data-caption">{caption}</div>}
  <SpreadsheetViewport className="di-chart-sheet" ariaLabel={label} readOnly rowHeaderLabel={categoryHeader}
   rowCount={rowCount} columnCount={headers.length} rowHeight={rowHeight} rowHeaderWidth={rowHeaderWidth}
   columnWidth={columnWidth} columnName={index=>headers[index]} rowName={rowLabel}
   getCell={(row,column)=>({text:displayValue(row,column)})}
   active={rowCount?active:undefined} onKeyDown={navigate} />
 </details>;
}
