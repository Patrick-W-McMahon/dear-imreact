import React, {useEffect,useId,useRef,useState} from "react";

export type DataGridValue=string|number|null|undefined;
export type DataGridEditor="text"|"number";

export interface DataGridColumn<Row>{
  /** Stable, unique column key. Omit editor for a read-only column. */
  id:string;
  label:string;
  getValue:(row:Row)=>DataGridValue;
  editor?:DataGridEditor;
}

export interface DataGridChange<Row>{
  row:Row;
  rowId:string;
  columnId:string;
  value:string|number;
}

export interface DataGridProps<Row>{
  label:string;
  rows:readonly Row[];
  columns:readonly DataGridColumn<Row>[];
  /** A stable unique row identifier, not its position in the table. */
  getRowId:(row:Row)=>string;
  /** The consumer applies a committed edit to its controlled rows. */
  onCellChange?:(change:DataGridChange<Row>)=>void;
  getRowLabel?:(row:Row)=>string;
  className?:string;
  emptyMessage?:string;
}

export function parseGridDraft(editor:DataGridEditor,text:string):string|number|undefined{
  if(editor==="text") return text;
  const value=text.trim();
  if(!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(value)) return undefined;
  const numeric=Number(value);
  return Number.isFinite(numeric)?numeric:undefined;
}

interface Draft{rowId:string;columnId:string;text:string;error?:string}
const keyFor=(rowId:string,columnId:string)=>JSON.stringify([rowId,columnId]);

export function DataGrid<Row>({label,rows,columns,getRowId,onCellChange,getRowLabel,className,
  emptyMessage="No rows to display."}:DataGridProps<Row>){
  const [draft,setDraft]=useState<Draft|null>(null);
  const errorId=useId();
  const editButtons=useRef(new Map<string,HTMLButtonElement>());
  const returnFocus=useRef<string|null>(null);
  const active=draft&&onCellChange&&rows.some(row=>getRowId(row)===draft.rowId)&&
    columns.some(column=>column.id===draft.columnId&&column.editor)?draft:null;

  useEffect(()=>{
    if(draft&&!active) setDraft(null);
    if(!draft&&returnFocus.current){
      editButtons.current.get(returnFocus.current)?.focus();
      returnFocus.current=null;
    }
  },[draft,active]);

  function finish(record:Draft){
    returnFocus.current=keyFor(record.rowId,record.columnId);
    setDraft(null);
  }

  return <div className={["di-data-grid",className].filter(Boolean).join(" ")}>
    <table className="di-data-grid-table">
      <caption>{label}</caption>
      <thead><tr>{columns.map(column=><th key={column.id} scope="col">{column.label}</th>)}</tr></thead>
      <tbody>{rows.length&&columns.length?rows.map(row=>{
        const rowId=getRowId(row), rowLabel=getRowLabel?.(row)??rowId;
        return <tr key={rowId}>{columns.map(column=>{
          const key=keyFor(rowId,column.id), value=column.getValue(row);
          const cellLabel=column.label+", "+rowLabel, editor=column.editor;
          const editing=active?.rowId===rowId&&active.columnId===column.id?active:null;
          const hasValue=value!=null&&value!=="";
          function commit(record:Draft,kind:DataGridEditor){
            const parsed=parseGridDraft(kind,record.text);
            if(parsed===undefined){setDraft({...record,error:"Enter a valid number."});return;}
            finish(record);
            if(parsed!==value) onCellChange?.({row,rowId,columnId:column.id,value:parsed});
          }
          return <td key={column.id} className="di-data-grid-cell">{editing&&editor?
            <div className="di-data-grid-editor" onKeyDown={event=>{
              if(event.key==="Escape"){event.preventDefault();event.stopPropagation();finish(editing);}
            }}>
              <input type="text" inputMode={editor==="number"?"decimal":undefined} autoFocus value={editing.text}
                aria-label={cellLabel} aria-invalid={editing.error?true:undefined}
                aria-describedby={editing.error?errorId:undefined}
                onChange={event=>setDraft({...editing,text:event.currentTarget.value,error:undefined})}
                onKeyDown={event=>{
                  if(event.key==="Enter"&&!event.nativeEvent.isComposing){
                    event.preventDefault();commit(editing,editor);
                  }
                }}/>
              <div className="di-data-grid-actions">
                <button type="button" onClick={()=>commit(editing,editor)}>Save</button>
                <button type="button" onClick={()=>finish(editing)}>Cancel</button>
              </div>
              {editing.error&&<div id={errorId} className="di-data-grid-error" role="alert">{editing.error}</div>}
            </div>
            :editor&&onCellChange?<button type="button" className="di-data-grid-edit"
                aria-label={"Edit "+cellLabel+(hasValue?": "+String(value):"")} disabled={Boolean(active)}
                ref={element=>{if(element) editButtons.current.set(key,element);else editButtons.current.delete(key);}}
                onClick={()=>setDraft({rowId,columnId:column.id,text:value==null?"":String(value)})}>{hasValue?value:"\u2014"}</button>
            :hasValue?value:"\u2014"}</td>;
        })}</tr>;
      }):<tr><td colSpan={Math.max(1,columns.length)}>{emptyMessage}</td></tr>}</tbody>
    </table>
  </div>;
}
