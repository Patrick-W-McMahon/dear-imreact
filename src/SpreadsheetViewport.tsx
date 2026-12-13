import React, { useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

export type SpreadsheetRawValue = string | number | boolean | Date | null;
export type SpreadsheetFormat =
  | {readonly kind:"currency";readonly currency:string;readonly locale?:string}
  | {readonly kind:"percent";readonly digits?:number;readonly locale?:string}
  | {readonly kind:"date";readonly dateStyle?:"short"|"medium"|"long"|"full";readonly locale?:string;readonly timeZone?:string}
  | {readonly kind:"custom";readonly name:string};
export type SpreadsheetValueFormatter=(value:SpreadsheetRawValue,format:SpreadsheetFormat,address:SpreadsheetAddress)=>ReactNode|undefined;
export interface SpreadsheetCell {
  /** Backward-compatible, explicit rendered content takes priority over raw formatting. */
  readonly text?: ReactNode;
  readonly value?: SpreadsheetRawValue;
  readonly format?: SpreadsheetFormat;
  readonly className?: string;
  readonly style?: CSSProperties;
  readonly label?: string;
}
export interface SpreadsheetAddress { readonly row: number; readonly column: number }
export interface SpreadsheetRange { readonly firstRow: number; readonly lastRow: number; readonly firstColumn: number; readonly lastColumn: number }
export interface SpreadsheetModel {
  readonly rowCount: number;
  readonly columnCount: number;
  /** Optional ascending logical row indices, e.g. for a filtered view. */
  readonly visibleRows?: readonly number[];
  readonly frozenRows?: number;
  readonly frozenColumns?: number;
  readonly rowHeight?: number;
  readonly columnWidth?: number;
  readonly rowHeaderWidth?: number;
  readonly overscan?: number;
  readonly selection?: SpreadsheetRange;
  /** Use column -1 for the active row header when rowHeaderLabel is supplied. */
  readonly active?: SpreadsheetAddress;
  readonly merges?: readonly SpreadsheetRange[];
  readonly getCell: (row: number, column: number) => SpreadsheetCell;
  /** Return undefined to fall back to the built-in format or display the raw value. */
  readonly formatCell?: SpreadsheetValueFormatter;
  readonly columnName?: (column: number) => string;
  readonly rowName?: (row: number) => string;
  /** Visible label for the row-heading column (defaults to row numbers). */
  readonly rowHeaderLabel?: string;
}
export type SpreadsheetHeaderTarget = {readonly kind:"sheet"} | {readonly kind:"row"|"column";readonly index:number};
export type SpreadsheetHeaderSelect = (range:SpreadsheetRange,target:SpreadsheetHeaderTarget,event:React.MouseEvent<HTMLButtonElement>)=>void;
/** Header selection addresses the logical sheet, regardless of scroll, filtering or frozen panes. */
export function spreadsheetHeaderRange(target:SpreadsheetHeaderTarget,rowCount:number,columnCount:number):SpreadsheetRange|undefined {
  if(!Number.isSafeInteger(rowCount)||!Number.isSafeInteger(columnCount)||rowCount<1||columnCount<1)return;
  if(target.kind==="sheet")return {firstRow:0,lastRow:rowCount-1,firstColumn:0,lastColumn:columnCount-1};
  const limit=target.kind==="row"?rowCount:columnCount,i=target.index;
  if(!Number.isSafeInteger(i)||i<0||i>=limit)return;
  return target.kind==="row"?{firstRow:i,lastRow:i,firstColumn:0,lastColumn:columnCount-1}:
    {firstRow:0,lastRow:rowCount-1,firstColumn:i,lastColumn:i};
}
export interface SpreadsheetTableProps extends SpreadsheetModel {
  readonly onHeaderSelect?: SpreadsheetHeaderSelect;
  readonly viewportHeight: number;
  readonly scrollTop: number;
  readonly idPrefix?: string;
}
const integer = (n:number|undefined, fallback:number) => Number.isFinite(n) ? Math.floor(n as number) : fallback;
const inRange = (r:number,c:number,m:SpreadsheetRange) => r>=m.firstRow&&r<=m.lastRow&&c>=m.firstColumn&&c<=m.lastColumn;
export function spreadsheetColumnName(index: number): string {
  let label = "";
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) label = String.fromCharCode(65 + (n - 1) % 26) + label;
  return label;
}
const spreadsheetIntl=new Map<string,Intl.NumberFormat|Intl.DateTimeFormat>();
function cachedFormat<T extends Intl.NumberFormat|Intl.DateTimeFormat>(key:string,create:()=>T):T {
  const found=spreadsheetIntl.get(key);
  if(found)return found as T;
  const next=create();
  if(spreadsheetIntl.size>=32)spreadsheetIntl.delete(spreadsheetIntl.keys().next().value!);
  spreadsheetIntl.set(key,next);return next;
}
/** Render typed values without coercing the stored value or treating a string as a formula. */
export function spreadsheetDisplayCell(data:SpreadsheetCell, address:SpreadsheetAddress, override?:SpreadsheetValueFormatter):ReactNode {
  if(Object.prototype.hasOwnProperty.call(data,"text"))return data.text;
  const value=data.value,fmt=data.format;
  if(value==null)return "";
  if(fmt){
    const supplied=override?.(value,fmt,address);
    if(supplied!==undefined)return supplied;
    try{
      if(fmt.kind==="currency"&&typeof value==="number"&&Number.isFinite(value))
        return cachedFormat(JSON.stringify([fmt.kind,fmt.locale,fmt.currency]),()=>new Intl.NumberFormat(fmt.locale,{style:"currency",currency:fmt.currency})).format(value);
      if(fmt.kind==="percent"&&typeof value==="number"&&Number.isFinite(value)){
        const digits=Math.max(0,Math.min(8,integer(fmt.digits,2)));
        return cachedFormat(JSON.stringify([fmt.kind,fmt.locale,digits]),()=>new Intl.NumberFormat(fmt.locale,{style:"percent",maximumFractionDigits:digits})).format(value);
      }
      if(fmt.kind==="date"&&value instanceof Date&&Number.isFinite(value.getTime())){
        const dateStyle=fmt.dateStyle??"medium",timeZone=fmt.timeZone??"UTC";
        return cachedFormat(JSON.stringify([fmt.kind,fmt.locale,dateStyle,timeZone]),()=>new Intl.DateTimeFormat(fmt.locale,{dateStyle,timeZone})).format(value);
      }
    }catch{/* An unknown locale/currency/zone should not hide the cell. */}
  }
  return value instanceof Date?(Number.isFinite(value.getTime())?value.toISOString().slice(0,10):""):String(value);
}
function lower(rows:readonly number[],target:number) {
  let lo=0,hi=rows.length;
  while(lo<hi){const mid=(lo+hi)>>>1;if(rows[mid]<target)lo=mid+1;else hi=mid;}
  return lo;
}
type DisplayRow={row:number;offset:number;frozen:boolean};
/** Controlled table sections for an app that already owns its scroll host and keyboard/edit events. */
export function SpreadsheetTableSections(props: SpreadsheetTableProps) {
  const rows=Math.max(0,integer(props.rowCount,0)),cols=Math.max(0,integer(props.columnCount,0));
  const rowHeight=Math.max(16,integer(props.rowHeight,25)),colWidth=Math.max(30,integer(props.columnWidth,104)),rowWidth=Math.max(26,integer(props.rowHeaderWidth,46));
  const freezeRows=Math.max(0,Math.min(rows,integer(props.frozenRows,0))),freezeCols=Math.max(0,Math.min(cols,integer(props.frozenColumns,0)));
  const overscan=Math.min(30,Math.max(0,integer(props.overscan,4)));
  const rowAt=(i:number)=>props.visibleRows?props.visibleRows[i]:i;
  const count=props.visibleRows?.length??rows;
  const frozenCount=props.visibleRows?lower(props.visibleRows,freezeRows):freezeRows;
  const normalCount=Math.max(0,count-frozenCount);
  const viewport=Math.max(rowHeight,props.viewportHeight||400);
  let first=Math.max(0,Math.min(normalCount,Math.floor(props.scrollTop/rowHeight)-overscan));
  let last=Math.min(normalCount,first+Math.ceil(viewport/rowHeight)+2*overscan+2);
  const merges=props.merges??[];
  // Extend a window intersecting an ordinary merged block so its owner and end remain present.
  // Do not walk the whole workbook: merges spanning visible/frozen/filter-separated rows are clipped.
  if (last>first) {
    const bound = (r:number)=>props.visibleRows?lower(props.visibleRows,r):r;
    const begin=rowAt(frozenCount+first),end=rowAt(frozenCount+last-1);
    for(const m of merges) {
      if(m.firstRow<=end&&m.lastRow>=begin&&m.lastRow-m.firstRow<=32) {
        first=Math.max(0,Math.min(first,bound(m.firstRow)-frozenCount));
        last=Math.min(normalCount,Math.max(last,bound(m.lastRow+1)-frozenCount));
      }
    }
  }
  const frozen:DisplayRow[]=Array.from({length:frozenCount},(_,i)=>({row:rowAt(i),offset:i,frozen:true}));
  const normal:DisplayRow[]=Array.from({length:last-first},(_,i)=>({row:rowAt(frozenCount+first+i),offset:i,frozen:false}));
  const selection=props.selection; const colName=props.columnName??spreadsheetColumnName;
  const labelRow=props.rowName??(r=>String(r+1));
  const header=(target:SpreadsheetHeaderTarget,label:string,content:ReactNode)=>{
    if(!props.onHeaderSelect)return content;
    const range=spreadsheetHeaderRange(target,rows,cols);
    const pressed=!!range&&!!selection&&inRange(range.firstRow,range.firstColumn,selection)&&inRange(range.lastRow,range.lastColumn,selection);
    return <button type="button" className="di-sheet-header-button" data-sheet-header={target.kind}
      aria-label={label} aria-pressed={pressed} disabled={!range} onClick={e=>{if(range)props.onHeaderSelect?.(range,target,e);}}>{content}</button>;
  };
  const sticky=(x:number|undefined,y:number|undefined,z:number):CSSProperties=>({
    position:"sticky",left:x,top:y,zIndex:z,
    background:"var(--di-sheet-header, var(--panel-solid, #202c3e))"
  });
  const cellRow=(entry:DisplayRow, segment:readonly DisplayRow[]) => {
    const {row,frozen,offset}=entry, top=(offset+1)*rowHeight;
    const rowMerges=merges.filter(m=>m.firstRow<=row&&m.lastRow>=row);
    const cells:React.ReactElement[]=[];
    for(let column=0;column<cols;column++){
      const merge=rowMerges.find(m=>column>=m.firstColumn&&column<=m.lastColumn);
      const ownerRow=merge?segment.find(e=>e.row>=merge.firstRow&&e.row<=merge.lastRow):null;
      if(merge&&(ownerRow!==entry||column!==merge.firstColumn))continue;
      const data=props.getCell(merge?.firstRow??row,column);
      const on=selection&&inRange(row,column,selection), active=props.active?.row===row&&props.active.column===column;
      const fixed=frozen||column<freezeCols;
      const style={...(fixed?sticky(column<freezeCols?rowWidth+column*colWidth:undefined,frozen?top:undefined,frozen?5:3):{}),height:rowHeight,...(fixed&&on?{background:"var(--di-sheet-selection, color-mix(in srgb, var(--di-sheet-accent, var(--accent, #89c5ff)) 18%, var(--di-sheet-header, var(--panel-solid, #202c3e))))"}:{}),...data.style};
      const rowSpan=merge?segment.filter(e=>e.row>=merge.firstRow&&e.row<=merge.lastRow).length:undefined;
      const colspan=merge?Math.min(cols-1,merge.lastColumn)-column+1:undefined;
      cells.push(<td key={column} id={props.idPrefix&&props.idPrefix+"-"+row+"-"+column} role="gridcell" aria-colindex={column+2}
        aria-selected={!!on} aria-label={data.label} data-r={row} data-c={column}
        className={["di-spreadsheet-cell",data.className,on?"sel":"",active?"cur":""].filter(Boolean).join(" ")}
        data-frozen={fixed||undefined} rowSpan={rowSpan} colSpan={colspan} style={style}>{spreadsheetDisplayCell(data,{row:merge?.firstRow??row,column},props.formatCell)}</td>);
    }
    const highlighted=selection&&row>=selection.firstRow&&row<=selection.lastRow;
    const activeHeader=!!props.rowHeaderLabel&&props.active?.row===row&&props.active.column===-1;
    return <tr key={row} aria-rowindex={row+2}><td className={"rh"+(highlighted?" hl":"")+(activeHeader?" cur":"")} data-row={row} role="rowheader" aria-colindex={props.rowHeaderLabel?1:undefined}
      id={props.rowHeaderLabel&&props.idPrefix?props.idPrefix+"-"+row+"--1":undefined} title={props.rowHeaderLabel?labelRow(row):undefined}
      style={{...sticky(0,frozen?top:undefined,frozen?7:4),height:rowHeight}}>{header({kind:"row",index:row},"Select row "+labelRow(row),labelRow(row))}</td>{cells}</tr>;
  };
  const spacer=(n:number,key:string)=>n>0?<tr key={key} aria-hidden="true" style={{height:n*rowHeight}}>
    <td colSpan={cols+1} style={{height:n*rowHeight,padding:0,border:0}} /></tr>:null;
  return <>
    <colgroup><col style={{width:rowWidth}}/>{Array.from({length:cols},(_,c)=><col key={c} style={{width:colWidth}}/>)}</colgroup>
    <thead><tr aria-rowindex={1}>
      <th className="rh" aria-label={props.onHeaderSelect||props.rowHeaderLabel?undefined:"Row number"} style={{...sticky(0,0,9),height:rowHeight}}>
        {header({kind:"sheet"},"Select entire sheet",props.rowHeaderLabel??<span className="di-sheet-corner-mark" aria-hidden="true"/>)}</th>
      {Array.from({length:cols},(_,c)=><th key={c} data-col={c} aria-colindex={c+2} scope="col"
        className={selection&&c>=selection.firstColumn&&c<=selection.lastColumn?"hl":""}
        style={sticky(c<freezeCols?rowWidth+c*colWidth:undefined,0,c<freezeCols?8:6)}>{header({kind:"column",index:c},"Select column "+colName(c),colName(c))}</th>)}
    </tr></thead>
    <tbody>{frozen.map(r=>cellRow(r,frozen))}{spacer(first,"before")}{normal.map(r=>cellRow(r,normal))}{spacer(normalCount-last,"after")}</tbody>
  </>;
}
export interface SpreadsheetViewportProps extends SpreadsheetModel {
  readonly ariaLabel?: string;
  /** Focus the semantic grid directly and expose the host-controlled active address. */
  readonly readOnly?: boolean;
  readonly className?: string;
  readonly onKeyDown?: React.KeyboardEventHandler<HTMLDivElement>;
  readonly onHeaderSelect?: SpreadsheetHeaderSelect;
  readonly onCellMouseDown?: (cell:SpreadsheetAddress,event:React.MouseEvent<HTMLDivElement>)=>void;
  /** Reports each new endpoint during a primary mouse drag. The app owns the range and anchor. */
  readonly onCellDragExtend?: (cell:SpreadsheetAddress)=>void;
  readonly onCellDoubleClick?: (cell:SpreadsheetAddress,event:React.MouseEvent<HTMLDivElement>)=>void;
}
/** Supply calculated display values and controlled selection. Workbook state and editing stay in the app. */
export function SpreadsheetViewport({ariaLabel="Spreadsheet",readOnly=false,className,onKeyDown,onHeaderSelect,onCellMouseDown,onCellDragExtend,onCellDoubleClick,...model}:SpreadsheetViewportProps) {
  const ref=useRef<HTMLDivElement>(null), idPrefix=useId();
  const drag=useRef<{id:number; last:SpreadsheetAddress}|null>(null);
  const [size,setSize]=useState({scrollTop:0,viewportHeight:400});
  const read=()=>{const el=ref.current;if(el)setSize(prev=>prev.scrollTop===el.scrollTop&&prev.viewportHeight===el.clientHeight?prev:{scrollTop:el.scrollTop,viewportHeight:el.clientHeight});};
  useLayoutEffect(()=>{read();if(typeof ResizeObserver==="undefined"||!ref.current)return;const observer=new ResizeObserver(read);observer.observe(ref.current);return()=>observer.disconnect();},[]);
  const address=(target:EventTarget|null,host:HTMLDivElement)=>{
    const cell=target instanceof Element?target.closest<HTMLTableCellElement>("td[data-r][data-c]"):null;
    if(!cell||!host.contains(cell)||cell.closest("table")?.parentElement!==host)return null;
    return {row:Number(cell.dataset.r),column:Number(cell.dataset.c)};
  };
  return <div ref={ref} className={["di-spreadsheet-viewport",className].filter(Boolean).join(" ")} tabIndex={readOnly?undefined:0} onScroll={read}
    onKeyDown={e=>{
      if(e.target instanceof Element&&e.target.closest("[data-sheet-header]")){
        if(e.key==="Escape"){e.preventDefault();e.currentTarget.focus({preventScroll:true});}
        return;
      }
      onKeyDown?.(e);
    }} onMouseDown={event=>{const cell=address(event.target,event.currentTarget);if(cell)onCellMouseDown?.(cell,event);}}
    onPointerDown={event=>{
      if(!onCellDragExtend||event.button!==0||event.pointerType!=="mouse")return;
      drag.current=null;
      if(event.target instanceof Element&&event.target.closest('button,input,select,textarea,a,[contenteditable=true]'))return;
      const cell=address(event.target,event.currentTarget);
      if(cell)drag.current={id:event.pointerId,last:cell};
    }}
    onPointerMove={event=>{
      const gesture=drag.current,host=event.currentTarget;
      if(!gesture||gesture.id!==event.pointerId)return;
      if(!(event.buttons&1)){drag.current=null;return;}
      const cell=address(host.ownerDocument.elementFromPoint(event.clientX,event.clientY),host);
      if(!cell||(cell.row===gesture.last.row&&cell.column===gesture.last.column))return;
      gesture.last=cell;
      if(!host.hasPointerCapture(event.pointerId))host.setPointerCapture(event.pointerId);
      onCellDragExtend?.(cell);
    }}
    onPointerUp={event=>{if(drag.current?.id===event.pointerId)drag.current=null;}}
    onPointerCancel={event=>{if(drag.current?.id===event.pointerId)drag.current=null;}}
    onLostPointerCapture={event=>{if(drag.current?.id===event.pointerId)drag.current=null;}}
    onDoubleClick={event=>{const cell=address(event.target,event.currentTarget);if(cell)onCellDoubleClick?.(cell,event);}}>
    <table className="di-spreadsheet" role="grid" aria-label={ariaLabel} aria-rowcount={model.rowCount+1} aria-colcount={model.columnCount+1}
      aria-multiselectable={readOnly?undefined:true} aria-readonly={readOnly||undefined} tabIndex={readOnly?0:undefined}
      aria-activedescendant={readOnly&&model.active?idPrefix+"-"+model.active.row+"-"+model.active.column:undefined} style={{width:(model.rowHeaderWidth??46)+model.columnCount*(model.columnWidth??104)}}>
      <SpreadsheetTableSections {...model} {...size} idPrefix={idPrefix}
        onHeaderSelect={onHeaderSelect?(range,target,event)=>{
          onHeaderSelect(range,target,event);
          if(event.detail>0&&!event.defaultPrevented)ref.current?.focus({preventScroll:true});
        }:undefined}/>
    </table>
  </div>;
}
