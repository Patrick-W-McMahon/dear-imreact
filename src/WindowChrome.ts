/** Presentation only. Consumer owns placement, focus return, lifecycle and content. */
export type WindowChromeVariant = "neutral" | "floating-widget";
export type WindowChromeAction = "minimize" | "maximize" | "restore" | "close";
export type WindowChromeState = {
  title: string; icon?: Node; maximized?: boolean; moving?: boolean; hidden?: boolean;
};
export interface WindowChromeOptions {
  variant?: WindowChromeVariant;
  className?: string;
  classes?: Partial<Record<"head"|"icon"|"title"|"actions"|"button"|"body"|"grip",string>>;
  role?: "dialog" | "region";
  dragLabel?: string;
  labels?: Partial<Record<WindowChromeAction,string>>;
  minimize?: boolean; maximize?: boolean; close?: boolean; resize?: boolean;
  keyboardMove?: boolean;
  onAction?: (action: WindowChromeAction, e: MouseEvent) => void;
  onTitlePointerDown?: (e: PointerEvent) => void;
  onTitleKeyDown?: (e: KeyboardEvent) => void;
  onResizePointerDown?: (e: PointerEvent) => void;
}
type GlyphShape={tag:"path"|"rect";attrs:Record<string,string>};
export const WINDOW_GLYPHS:Record<WindowChromeAction,ReadonlyArray<GlyphShape>>={
  minimize:[{tag:"path",attrs:{d:"M6 17h12"}}],
  maximize:[{tag:"rect",attrs:{x:"5",y:"5",width:"14",height:"14",rx:"1.5"}}],
  restore:[{tag:"rect",attrs:{x:"5",y:"8",width:"11",height:"11",rx:"1.5"}},{tag:"path",attrs:{d:"M9 8V5h10v10h-3"}}],
  close:[{tag:"path",attrs:{d:"M6 6l12 12M18 6 6 18"}}],
};
const defaults={minimize:"Minimise",maximize:"Maximise",restore:"Restore size",close:"Close"};
function symbol(doc: Document, action: WindowChromeAction) {
  const svg=doc.createElementNS("http://www.w3.org/2000/svg","svg");
  svg.setAttribute("viewBox","0 0 24 24");svg.setAttribute("aria-hidden","true");svg.setAttribute("focusable","false");
  for(const {tag,attrs} of WINDOW_GLYPHS[action]){
    const shape=doc.createElementNS(svg.namespaceURI,tag);
    for(const [name,value] of Object.entries(attrs))shape.setAttribute(name,value);
    svg.append(shape);
  }
  return svg;
}
export function createWindowChrome(root: HTMLElement, initial: WindowChromeState, options: WindowChromeOptions = {}) {
  const doc=root.ownerDocument;
  function node<K extends keyof HTMLElementTagNameMap>(tag: K, part: string, into: HTMLElement) {
    const n=doc.createElement(tag);n.className=["di-window-"+part,options.classes?.[part as keyof NonNullable<WindowChromeOptions["classes"]>]].filter(Boolean).join(" ");n.dataset.dearWindowPart=part;into.append(n);return n;
  }
  root.classList.add("di-window","di-window--"+(options.variant??"neutral"));
  for(const c of (options.className??"").split(/\s+/).filter(Boolean))root.classList.add(c);
  root.setAttribute("role",options.role??"dialog");
  if((options.role??"dialog")==="dialog")root.setAttribute("aria-modal","false");
  const header=node("header","head",root);
  // Grip and keyboard semantics are supplied by a host with real movement.
  if(options.keyboardMove||options.onTitleKeyDown) {
    header.tabIndex=0;
    header.setAttribute("aria-label",options.dragLabel??"Window position. Use arrow keys to move, Shift plus arrows to resize.");
  }
  const icon=node("span","icon",header);icon.setAttribute("aria-hidden","true");
  const title=node("b","title",header);
  const actions=node("span","actions",header);
  const buttons: Partial<Record<"minimize"|"maximize"|"close",HTMLButtonElement>> = {};
  let state: WindowChromeState=initial;
  const actionFor=(which: "minimize"|"maximize"|"close"): WindowChromeAction => which==="maximize"&&state.maximized?"restore":which;
  for(const name of ["minimize","maximize","close"] as const) if(options[name]!==false) {
    const b=node("button","button",actions);b.type="button";b.dataset.dearWindowAction=name;buttons[name]=b;
    if(options.onAction)b.addEventListener("click",e=>options.onAction?.(actionFor(name),e));
  }
  const body=node("div","body",root);
  const grip=options.resize===false?null:node("div","grip",root);
  grip?.setAttribute("aria-hidden","true");
  if(options.onTitlePointerDown)header.addEventListener("pointerdown",e=>{if(!(e.target as Element).closest("button"))options.onTitlePointerDown?.(e);});
  if(options.onTitleKeyDown)header.addEventListener("keydown",e=>{if(e.target===header)options.onTitleKeyDown?.(e);});
  if(options.onResizePointerDown)grip?.addEventListener("pointerdown",options.onResizePointerDown);
  let lastIcon: Node|undefined;
  function update(next: WindowChromeState) {
    state=next;
    title.textContent=next.title;
    if(next.icon!==lastIcon){icon.replaceChildren(...(next.icon?[next.icon]:[]));lastIcon=next.icon;}
    root.setAttribute("aria-label",next.title);
    root.classList.toggle("di-window-moving",!!next.moving);
    root.classList.toggle("di-window-maximized",!!next.maximized);root.hidden=!!next.hidden;
    if(grip)grip.hidden=!!next.maximized;
    for(const name of ["minimize","maximize","close"] as const) {
      const b=buttons[name];if(!b)continue;
      const action=actionFor(name),label=options.labels?.[action]??defaults[action];
      if(b.dataset.icon!==action){b.replaceChildren(symbol(doc,action));b.dataset.icon=action;}
      b.title=label;b.setAttribute("aria-label",label);
    }
  }
  update(initial);
  return {header,icon,title,actions,buttons,body,grip,update};
}

