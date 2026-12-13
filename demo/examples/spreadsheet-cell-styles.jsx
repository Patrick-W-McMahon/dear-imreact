import {useState} from "react";
import {SpreadsheetViewport,spreadsheetColumnName} from "dear-imreact";

const data=[
 ["Region","Revenue","Margin","Closed"],
 ["North",12950.5,.237,new Date(Date.UTC(2026,0,15))],
 ["West",8791.25,.086,new Date(Date.UTC(2026,2,1))],
 ["South",16220,.31,new Date(Date.UTC(2026,3,9))],
];
const format=[undefined,{kind:"currency",currency:"USD",locale:"en-US"},{kind:"percent",digits:1,locale:"en-US"},{kind:"date",locale:"en-US",timeZone:"UTC"}];
const palette={lagoon:"Lagoon",orchid:"Orchid",amber:"Amber"};
const borders={solid:"Solid",dashed:"Dashed",double:"Double"};
const families={sans:"System sans",serif:"Georgia / serif",mono:"System monospace"};
const font={sans:"system-ui,sans-serif",serif:"Georgia,serif",mono:"ui-monospace,Consolas,monospace"};
const defaults=[
 {color:"lagoon",border:"solid",family:"sans",weight:600,size:15},
 {color:"orchid",border:"dashed",family:"serif",weight:400,size:17},
 {color:"amber",border:"double",family:"mono",weight:700,size:13},
];

export default function SpreadsheetCellStyles(){
 const [active,setActive]=useState({row:1,column:1});
 const [styles,setStyles]=useState({});
 const [formatted,setFormatted]=useState(true);
 const key=(r,c)=>r+":"+c;
 const styleFor=(r,c)=>styles[key(r,c)]??defaults[r-1];
 const current=styleFor(active.row,active.column);
 const name=spreadsheetColumnName(active.column)+(active.row+1);
 const change=(field,value)=>setStyles(prev=>({...prev,[key(active.row,active.column)]:{...current,[field]:value}}));
 return <section aria-label="Spreadsheet cell styles lab" className="demo-sheet-styles">
  <fieldset>
   <legend>Style cell <output aria-label="Styled cell" data-sheet-style-cell>{name}</output></legend>
   <label>Fill palette <select value={current.color} onChange={e=>change("color",e.target.value)}>{Object.entries(palette).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
   <label>Border <select value={current.border} onChange={e=>change("border",e.target.value)}>{Object.entries(borders).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
   <label>Typeface <select value={current.family} onChange={e=>change("family",e.target.value)}>{Object.entries(families).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
   <label>Weight <select value={current.weight} onChange={e=>change("weight",+e.target.value)}><option value={400}>Regular</option><option value={600}>Semibold</option><option value={700}>Bold</option></select></label>
   <label>Size <select value={current.size} onChange={e=>change("size",+e.target.value)}>{[13,15,17,19].map(size=><option key={size} value={size}>{size} px</option>)}</select></label>
   <label><input type="checkbox" checked={formatted} onChange={e=>setFormatted(e.target.checked)}/> Format values</label>
  </fieldset>
  <SpreadsheetViewport ariaLabel="Cell style example worksheet" rowCount={data.length} columnCount={4}
   className="demo-sheet-format-viewport" rowHeight={42} columnWidth={126} active={active}
   onCellMouseDown={(cell,e)=>{if(e.button!==0||cell.row===0)return;e.preventDefault();setActive(cell);e.currentTarget.focus({preventScroll:true});}}
   onKeyDown={e=>{const d={ArrowUp:[-1,0],ArrowDown:[1,0],ArrowLeft:[0,-1],ArrowRight:[0,1]}[e.key];if(!d)return;
    e.preventDefault();setActive({row:Math.max(1,Math.min(data.length-1,active.row+d[0])),column:Math.max(0,Math.min(3,active.column+d[1]))});}}
   getCell={(r,c)=>{
    const value=data[r][c];
    if(!r)return {value,className:"demo-sheet-style-heading"};
    const visual=styleFor(r,c);
    return {value,format:formatted?format[c]:undefined,
      className:"demo-sheet-style-cell",
      style:{backgroundColor:`var(--sheet-${visual.color}-fill)`,color:`var(--sheet-${visual.color}-ink)`,
       borderBottom:`3px ${visual.border} var(--sheet-${visual.color}-edge)`,
       fontFamily:font[visual.family],fontWeight:visual.weight,fontSize:visual.size}};
   }}/>
  <p>Click a data cell or use the arrow keys to pick one. Styling affects only that cell, not the stored value.</p>
 </section>;
}
