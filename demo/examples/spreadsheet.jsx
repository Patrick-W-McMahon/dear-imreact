import {useState} from "react";
import {SpreadsheetViewport, spreadsheetColumnName} from "dear-imreact";

const rowCount=1200, columnCount=14, rowHeight=26, columnWidth=106;
const title=(r,c)=>r===0?["Week","Channel","Units","Status"][c]||"Metric "+(c+1):
  c===0?"Week "+r:c===1?["Email","Partner","Store"][r%3]:c===2?String((r*23)%640):c===3?(r%7?"Ready":"Review"):String((r*7+c*3)%100);
const key=(r,c)=>r+":"+c;
const bound=(v,max)=>Math.max(0,Math.min(max-1,v));
export default function SpreadsheetExample({example="sales"}={}){
 const [freezeRow,setFreezeRow]=useState(true),[freezeColumn,setFreezeColumn]=useState(true);
 const [cell,setCell]=useState({row:1,column:0}),[anchor,setAnchor]=useState({row:1,column:0});
 const [headerRange,setHeaderRange]=useState();
 const [values,setValues]=useState({}),[draft,setDraft]=useState("Week 1");
 const label=spreadsheetColumnName(cell.column)+(cell.row+1);
 const val=(r,c)=>values[key(r,c)]??title(r,c);
 const pick=(next,extend)=>{
  setHeaderRange(undefined);setCell(next);if(!extend)setAnchor(next);setDraft(val(next.row,next.column));
 };
 const sel=headerRange??{firstRow:Math.min(cell.row,anchor.row),lastRow:Math.max(cell.row,anchor.row),
 firstColumn:Math.min(cell.column,anchor.column),lastColumn:Math.max(cell.column,anchor.column)};
 const rangeText=spreadsheetColumnName(sel.firstColumn)+(sel.firstRow+1)+":"+spreadsheetColumnName(sel.lastColumn)+(sel.lastRow+1);
 return <section className="demo-sheet-example" aria-label={example==="freeze"?"Frozen panes lab":example==="selection"?"Area selection lab":"Spreadsheet example"}>
  {example==="freeze"&&<fieldset className="demo-sheet-controls"><legend>Freeze panes</legend>
    <label><input type="checkbox" checked={freezeRow} onChange={e=>setFreezeRow(e.target.checked)}/> Freeze first row</label>{" "}
    <label><input type="checkbox" checked={freezeColumn} onChange={e=>setFreezeColumn(e.target.checked)}/> Freeze first column</label>
  </fieldset>}
  {example==="selection"&&<p>Selected area: <output aria-label="Selected area" data-demo-sheet-range>{rangeText}</output>{" "}
    <small>{sel.lastRow-sel.firstRow+1} rows by {sel.lastColumn-sel.firstColumn+1} columns</small></p>}
  <div className="demo-sheet-edit"><label>Value for <strong>{label}</strong> <input aria-label="Selected cell value" value={draft}
    onChange={e=>setDraft(e.target.value)}/></label>
    <button type="button" onClick={()=>setValues(m=>({...m,[key(cell.row,cell.column)]:draft}))}>Apply cell</button></div>
  <SpreadsheetViewport ariaLabel="Synthetic sales spreadsheet" className="demo-sheet-viewport" rowCount={rowCount} columnCount={columnCount}
    rowHeight={rowHeight} columnWidth={columnWidth} frozenRows={freezeRow?1:0} frozenColumns={freezeColumn?1:0} selection={sel} active={cell}
    getCell={(row,column)=>({text:val(row,column)})}
    onHeaderSelect={(range,target)=>{
      const next={row:target.kind==="row"?target.index:cell.row,column:target.kind==="column"?target.index:cell.column};
      setCell(next);setAnchor(next);setDraft(val(next.row,next.column));setHeaderRange(range);
    }}
    onCellMouseDown={(c,e)=>{if(e.button!==0)return;e.preventDefault();pick(c,e.shiftKey);e.currentTarget.focus({preventScroll:true});}}
    onCellDragExtend={c=>pick(c,true)}
    onCellDoubleClick={(c,e)=>{pick(c,false);e.currentTarget.closest("section").querySelector("input").focus();}}
    onKeyDown={e=>{
      const d={ArrowUp:[-1,0],ArrowDown:[1,0],ArrowLeft:[0,-1],ArrowRight:[0,1]}[e.key];
      if(!d)return;e.preventDefault();
      const next={row:bound(cell.row+d[0],rowCount),column:bound(cell.column+d[1],columnCount)};
      const host=e.currentTarget;
      if(next.row>0){const y=next.row*rowHeight;if(y<host.scrollTop+rowHeight)host.scrollTop=Math.max(0,y-rowHeight);
      else if(y+rowHeight*2>host.scrollTop+host.clientHeight)host.scrollTop=y+rowHeight*2-host.clientHeight;}
      if(next.column>0){const x=46+next.column*columnWidth;if(x<host.scrollLeft+46+columnWidth)host.scrollLeft=Math.max(0,x-46-columnWidth);
      else if(x+columnWidth>host.scrollLeft+host.clientWidth)host.scrollLeft=x+columnWidth-host.clientWidth;}
      pick(next,e.shiftKey);
    }}/>
  <p className="demo-sheet-hint">Select a column letter, row number, or top-left corner for a whole column, row, or sheet. Drag cells or use Shift with the arrow keys for a range. The first row and column stay frozen when you scroll.</p>
 </section>;
}
export const FreezeSpreadsheetExample=()=> <SpreadsheetExample example="freeze"/>;
export const SelectSpreadsheetExample=()=> <SpreadsheetExample example="selection"/>;