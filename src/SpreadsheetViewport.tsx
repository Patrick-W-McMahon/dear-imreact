import React, { useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

export interface SpreadsheetCell {
  readonly text: ReactNode;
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
  readonly active?: SpreadsheetAddress;
  readonly merges?: readonly SpreadsheetRange[];
  readonly getCell: (row: number, column: number) => SpreadsheetCell;
  readonly columnName?: (column: number) => string;
  readonly rowName?: (row: number) => string;
}
export interface SpreadsheetTableProps extends SpreadsheetModel {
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
      const style={...(fixed?sticky(column<freezeCols?rowWidth+column*colWidth:undefined,frozen?top:undefined,frozen?5:3):{}),height:rowHeight,...data.style};
      const rowSpan=merge?segment.filter(e=>e.row>=merge.firstRow&&e.row<=merge.lastRow).length:undefined;
      const colspan=merge?Math.min(cols-1,merge.lastColumn)-column+1:undefined;
      cells.push(<td key={column} id={props.idPrefix&&props.idPrefix+"-"+row+"-"+column} role="gridcell" aria-colindex={column+2}
        aria-selected={!!on} aria-label={data.label} data-r={row} data-c={column}
        className={["di-spreadsheet-cell",data.className,on?"sel":"",active?"cur":""].filter(Boolean).join(" ")}
        data-frozen={fixed||undefined} rowSpan={rowSpan} colSpan={colspan} style={style}>{data.text}</td>);
    }
    const highlighted=selection&&row>=selection.firstRow&&row<=selection.lastRow;
    return <tr key={row} aria-rowindex={row+2}><td className={"rh"+(highlighted?" hl":"")} data-row={row} role="rowheader"
      style={{...sticky(0,frozen?top:undefined,frozen?7:4),height:rowHeight}}>{labelRow(row)}</td>{cells}</tr>;
  };
  const spacer=(n:number,key:string)=>n>0?<tr key={key} aria-hidden="true" style={{height:n*rowHeight}}>
    <td colSpan={cols+1} style={{height:n*rowHeight,padding:0,border:0}} /></tr>:null;
  return <>
    <colgroup><col style={{width:rowWidth}}/>{Array.from({length:cols},(_,c)=><col key={c} style={{width:colWidth}}/>)}</colgroup>
    <thead><tr aria-rowindex={1}>
      <th className="rh" aria-label="Row number" style={{...sticky(0,0,9),height:rowHeight}} />
      {Array.from({length:cols},(_,c)=><th key={c} data-col={c} aria-colindex={c+2} scope="col"
        className={selection&&c>=selection.firstColumn&&c<=selection.lastColumn?"hl":""}
        style={sticky(c<freezeCols?rowWidth+c*colWidth:undefined,0,c<freezeCols?8:6)}>{colName(c)}</th>)}
    </tr></thead>
    <tbody>{frozen.map(r=>cellRow(r,frozen))}{spacer(first,"before")}{normal.map(r=>cellRow(r,normal))}{spacer(normalCount-last,"after")}</tbody>
  </>;
}
export interface SpreadsheetViewportProps extends SpreadsheetModel {
  readonly ariaLabel?: string;
  readonly className?: string;
  readonly onKeyDown?: React.KeyboardEventHandler<HTMLDivElement>;
  readonly onCellMouseDown?: (cell:SpreadsheetAddress,event:React.MouseEvent<HTMLDivElement>)=>void;
  readonly onCellDoubleClick?: (cell:SpreadsheetAddress,event:React.MouseEvent<HTMLDivElement>)=>void;
}
/** Supply calculated display values and controlled selection. Workbook state and editing stay in the app. */
export function SpreadsheetViewport({ariaLabel="Spreadsheet",className,onKeyDown,onCellMouseDown,onCellDoubleClick,...model}:SpreadsheetViewportProps) {
  const ref=useRef<HTMLDivElement>(null), idPrefix=useId();
  const [size,setSize]=useState({scrollTop:0,viewportHeight:400});
  const read=()=>{const el=ref.current;if(el)setSize(prev=>prev.scrollTop===el.scrollTop&&prev.viewportHeight===el.clientHeight?prev:{scrollTop:el.scrollTop,viewportHeight:el.clientHeight});};
  useLayoutEffect(()=>{read();if(typeof ResizeObserver==="undefined"||!ref.current)return;const observer=new ResizeObserver(read);observer.observe(ref.current);return()=>observer.disconnect();},[]);
  const address=(event:React.MouseEvent<HTMLDivElement>)=>{
    const cell=(event.target as Element).closest("td[data-r][data-c]") as HTMLTableCellElement|null;
    if(!cell||!event.currentTarget.contains(cell))return null;
    return {row:Number(cell.dataset.r),column:Number(cell.dataset.c)};
  };
  return <div ref={ref} className={["di-spreadsheet-viewport",className].filter(Boolean).join(" ")} tabIndex={0} onScroll={read}
    onKeyDown={onKeyDown} onMouseDown={event=>{const cell=address(event);if(cell)onCellMouseDown?.(cell,event);}}
    onDoubleClick={event=>{const cell=address(event);if(cell)onCellDoubleClick?.(cell,event);}}>
    <table className="di-spreadsheet" role="grid" aria-label={ariaLabel} aria-rowcount={model.rowCount+1} aria-colcount={model.columnCount+1}
      aria-multiselectable={true} style={{width:(model.rowHeaderWidth??46)+model.columnCount*(model.columnWidth??104)}}>
      <SpreadsheetTableSections {...model} {...size} idPrefix={idPrefix}/>
    </table>
  </div>;
}
