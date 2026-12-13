import {useState} from "react";
import {SpreadsheetViewport} from "dear-imreact";

const data=[
 ["Period","Revenue","Margin","Closed"],
 ["North",12950.5,.237,new Date(Date.UTC(2026,0,15))],
 ["West",8791.25,.086,new Date(Date.UTC(2026,2,1))],
 ["South",16220,.31,new Date(Date.UTC(2026,3,9))],
 ["Total",37961.75,.220,new Date(Date.UTC(2026,3,30))],
];
const formats=[
 {kind:"custom",name:"period"}, {kind:"currency",currency:"USD",locale:"en-US"},
 {kind:"percent",digits:1,locale:"en-US"}, {kind:"date",dateStyle:"medium",locale:"en-US",timeZone:"UTC"},
];
export default function SpreadsheetFormatting(){
 const [formatted,setFormatted]=useState(true);
 return <section className="demo-sheet-formatting" aria-label="Spreadsheet formatting lab">
  <label><input type="checkbox" checked={formatted} onChange={e=>setFormatted(e.target.checked)}/> Show formatting</label>
  <SpreadsheetViewport ariaLabel="Formatting example worksheet" rowCount={data.length} columnCount={4}
    className="demo-sheet-format-viewport" rowHeight={32} columnWidth={120} frozenRows={1}
    formatCell={(value,meta)=>meta.kind==="custom"&&meta.name==="period"?"Region: "+value:undefined}
    getCell={(r,c)=>{
      const v=data[r][c], low=r>0&&c===2&&typeof v==="number"&&v<.1;
      return {value:v,format:formatted&&r>0?formats[c]:undefined,
        className:formatted?(r===0?"demo-sheet-format-head":r===data.length-1?"demo-sheet-format-total":low?"demo-sheet-format-alert":undefined):undefined};
    }}/>
  <p>The underlying values stay numbers and dates. Formatting changes only what the sheet displays.</p>
 </section>;
}
