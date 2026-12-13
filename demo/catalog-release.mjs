const requiredAssets=["style.css","catalog.css","workspace.js"];

export function catalogRelease(document,baseUrl){
 const versions=new Map();
 for(const el of document.querySelectorAll('link[rel="stylesheet"][href],script[src]')){
  const raw=el.getAttribute(el.tagName==="LINK"?"href":"src");
  try{
   const u=new URL(raw,baseUrl),name=u.pathname.split("/").at(-1),v=u.searchParams.get("v");
   if(u.origin===new URL(baseUrl).origin&&requiredAssets.includes(name)&&/^[a-f0-9]{12}$/.test(v??""))versions.set(name,v);
  }catch{/* Ignore unrelated or invalid assets. */}
 }
 return requiredAssets.every(name=>versions.has(name))?requiredAssets.map(name=>versions.get(name)).join("-"):null;
}
