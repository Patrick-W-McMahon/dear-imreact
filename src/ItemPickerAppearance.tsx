import React,{useState,type CSSProperties} from "react";

export type ItemPickerMenuHighlight="fill"|"bar"|"outline"|"solid"|"text"|"underline";
export type ItemPickerAppearance =
 | {kind:"theme";background?:string;surface?:string;text?:string;accent?:string;secondary?:string}
 | {kind:"image";src?:string}
 | {kind:"layout";layout?:"workspace"|"login";src?:string}
 | {kind:"menu-style";style:ItemPickerMenuHighlight;labels?:readonly [string,string]};

const simpleColor=/^rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*(?:,\s*(?:0|1|0?\.\d+)\s*)?\)$/i;
/** Accept only literal hex and RGB colors. */
export function safeItemPickerColor(value:unknown):string|undefined {
 if(typeof value!=="string"||value.length>80)return undefined;
 const v=value.trim();
 return (/^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(v)||simpleColor.test(v))?v:undefined;
}
/** Resolve an HTTP(S) image on the same origin as the host. Never fetches the image itself. */
export function safeItemPickerImage(src:unknown,base?:string):string|undefined {
 if(typeof src!=="string"||!src.trim()||src.length>1000)return undefined;
 const originBase=base??(typeof location!=="undefined"?location.href:undefined);
 if(!originBase)return undefined;
 try{
  const b=new URL(originBase),u=new URL(src,b);
  if((u.protocol==="http:"||u.protocol==="https:")&&u.origin===b.origin&&!u.username&&!u.password)return u.href;
 }catch{}
 return undefined;
}
const highlights=new Set<string>(["fill","bar","outline","solid","text","underline"]);

export interface ItemPickerAppearancePreviewProps {
 appearance?:ItemPickerAppearance;
 /** Host URL used to resolve and restrict image addresses. Defaults to the current page. */
 baseUrl?:string;
}
/** Decorative, data-only preview. Unsupported or unsafe input falls back to local artwork or nothing. */
export function ItemPickerAppearancePreview({appearance:a,baseUrl}:ItemPickerAppearancePreviewProps){
 const url=a&&(a.kind==="image"||a.kind==="layout")?safeItemPickerImage(a.src,baseUrl):undefined;
 const [failed,setFailed]=useState<string>();
 if(!a)return null;
 if(a.kind==="theme"){
  const style:Record<string,string>={};
  const set=(name:string,value:unknown)=>{const c=safeItemPickerColor(value);if(c)style[name]=c;};
  set("--di-preview-bg",a.background);set("--di-preview-surface",a.surface);set("--di-preview-text",a.text);
  set("--di-preview-accent",a.accent);set("--di-preview-secondary",a.secondary);
  return <span className="di-appearance-preview di-appearance-theme" style={style as CSSProperties} aria-hidden="true">
   <span className="di-appearance-theme-panel"><i/><i/><b/><em/></span>
  </span>;
 }
 if(url&&failed!==url)return <span className="di-appearance-preview di-appearance-layout" aria-hidden="true">
  <img src={url} alt="" referrerPolicy="no-referrer" onError={()=>setFailed(url)}/>
 </span>;
 if(a.kind==="image"||a.kind==="layout"){
  const login=a.kind==="layout"&&a.layout==="login";
  return <span className="di-appearance-preview di-appearance-layout" data-layout={login?"login":"workspace"} aria-hidden="true">
   <svg viewBox="-6 -4 172 100" focusable="false">
    {login?<>
     <rect x="30" y="14" width="100" height="62" rx="2" className="di-appearance-line"/>
     <rect x="30" y="14" width="52" height="62" className="di-appearance-fill"/>
     <circle cx="42" cy="27" r="5" className="di-appearance-accent"/>
     <path d="M90 33h26m-26 10h26m-26 10h26 M38 54h34m-34 8h34" className="di-appearance-stroke"/>
    </>:<>
     <rect x="0" y="0" width="38" height="90" className="di-appearance-fill"/>
     <rect x="38" y="0" width="122" height="14" className="di-appearance-fill"/>
     <path d="M6 25h24 M6 39h24 M6 53h24" className="di-appearance-stroke"/>
     <path d="M46 27h104" className="di-appearance-stroke"/>
     <rect x="46" y="36" width="65" height="40" className="di-appearance-line"/>
     <rect x="119" y="36" width="31" height="40" className="di-appearance-line"/>
    </>}
   </svg>
  </span>;
 }
 if(a.kind==="menu-style"&&highlights.has(a.style))return <span className="di-appearance-preview di-appearance-menu" data-highlight={a.style} aria-hidden="true">
  <span>{a.labels?.[0]??"Projects"}</span><span className="di-appearance-menu-selected">{a.labels?.[1]??"Overview"}</span>
 </span>;
 return null;
}
