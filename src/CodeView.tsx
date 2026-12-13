import {useEffect,useRef,useState} from "react";

export interface CodeViewProps {
 value:string;
 mode?:"view"|"edit";
 onChange?:(value:string)=>void;
 label?:string;
 language?:string;
 wrap?:boolean;
 rows?:number;
 showCopy?:boolean;
 className?:string;
}

/** Treats code as text. The caller owns the document, mode, and any execution. */
export function CodeView({value,mode="view",onChange,label="Code",language,wrap=true,rows=9,showCopy=true,className}:CodeViewProps){
 const code=useRef<HTMLElement>(null),editor=useRef<HTMLTextAreaElement>(null);
 const [status,setStatus]=useState("");
 const version=useRef(0);
 useEffect(()=>{version.current++;setStatus("");},[value,mode]);
 async function copy(){
  const attempt=++version.current;
  try {
   if(!navigator.clipboard?.writeText)throw new Error("Clipboard unavailable");
   await navigator.clipboard.writeText(value);
   if(attempt===version.current)setStatus("Copied");
  }catch{
   if(attempt!==version.current)return;
   const field=editor.current;
   if(field){field.focus();field.select();}
   else if(code.current){
    code.current.parentElement?.focus();
    const doc=code.current.ownerDocument,selection=doc.getSelection(),range=doc.createRange();
    range.selectNodeContents(code.current);selection?.removeAllRanges();selection?.addRange(range);
   }
   setStatus("Clipboard unavailable. Press Ctrl+C or Command+C to copy.");
  }
 }
 return <section className={["di-code-view",className].filter(Boolean).join(" ")} aria-label={label} data-mode={mode} data-wrap={wrap}>
  <div className="di-code-view-header">
   <span className="di-code-view-label">{label}</span>
   {language&&<span className="di-code-view-language">{language}</span>}
   {showCopy&&<button type="button" className="di-code-view-copy" onClick={copy} aria-label={"Copy "+label}>Copy</button>}
  </div>
  {mode==="edit"?
   <textarea className="di-code-view-text" ref={editor} aria-label={label+" editor"} value={value} onChange={e=>onChange?.(e.currentTarget.value)}
    rows={rows} wrap={wrap?"soft":"off"} readOnly={!onChange} spellCheck={false} autoComplete="off" autoCapitalize="off"/>:
   <pre className="di-code-view-text" aria-label={label+" text"} tabIndex={0}><code ref={code}>{value}</code></pre>}
  {showCopy&&<div className="di-code-view-status" role="status" aria-live="polite">{status}</div>}
 </section>;
}
