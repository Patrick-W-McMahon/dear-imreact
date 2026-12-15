import {useEffect, useId, useLayoutEffect, useRef, useState, type PointerEvent} from "react";
import {createPortal} from "react-dom";
import {NumberSlider} from "./NumberControls.js";
import {formatColor, parsePickerColor, type ColorFormat, type HslColor} from "./colorMath.js";

const useBrowserLayoutEffect = typeof document === 'undefined' ? useEffect : useLayoutEffect;

const basePalette = ["#0f172a","#334155","#94a3b8","#f8fafc","#dc2626","#ea580c","#eab308","#16a34a",
  "#0d9488","#0284c7","#2563eb","#7c3aed","#c026d3","#db2777","#92400e","#f97316"] as const;

export type ColorPickerLayout = "wheel" | "spectrum" | "square" | "compact";

export interface ColorPickerProps {
  /** Pop-out layout; defaults to the original wheel. */
  layout?: ColorPickerLayout;
  id?: string;
  label?: string;
  value: string;
  onChange: (value: string) => void;
  /** Formats available in the pop-out and returned by onChange. */
  formats?: readonly ColorFormat[];
  defaultFormat?: ColorFormat;
  presets?: readonly string[];
  savedColors?: readonly string[];
  onSavedColorsChange?: (colors: string[]) => void;
  disabled?: boolean;
  "aria-describedby"?: string;
}

export function ColorPicker({
  id, label = "Color", value, onChange, formats = ["hex","rgb","hsl"], defaultFormat = "hex",
  layout = "wheel", presets = basePalette, savedColors, onSavedColorsChange, disabled, "aria-describedby": describedBy,
}: ColorPickerProps) {
  const panelId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const wheelPointer = useRef<number | null>(null);
  const [opened,setOpened] = useState(false);
  const [stored,setStored] = useState<string[]>([]);
  const [selectedFormat,setSelectedFormat] = useState(defaultFormat);
  const [editing,setEditing] = useState<string | null>(null);
  const [invalid,setInvalid] = useState(false);
  const [last,setLast] = useState<{key:string;color:HslColor} | null>(null);
  const [position,setPosition] = useState({left:8,top:8,maxHeight:340,side:"below"});
  const options: ColorFormat[] = formats.length ? [...new Set(formats)] : ["hex"];
  const format = options.includes(selectedFormat) ? selectedFormat : options[0];
  const parsed = parsePickerColor(value) ?? {h:210,s:70,l:50};
  const color = last?.key === formatColor(parsed,"hex") ? last.color : parsed;
  const hex = formatColor(color,"hex");
  const text = formatColor(color,format);
  const open = opened && !disabled;
  const saved = savedColors ?? stored;
  function select(next: HslColor) {
    setLast({key:formatColor(next,"hex"),color:next});
    setEditing(null);
    setInvalid(false);
    onChange(formatColor(next,format));
  }
  function close(restore = false) {
    setOpened(false);
    setEditing(null);
    setInvalid(false);
    if (restore) trigger.current?.focus();
  }
  useBrowserLayoutEffect(() => {
    if (!open) return;
    function place() {
      const button = trigger.current, pop = panel.current;
      if (!button || !pop) return;
      const rect = button.getBoundingClientRect(), gap = 8, edge = 8;
      const below = innerHeight - rect.bottom - edge - gap;
      const above = rect.top - edge - gap;
      const flip = below < pop.scrollHeight && above > below;
      const maxHeight = Math.max(72, Math.floor(flip ? above : below));
      const top = flip ? Math.max(edge,rect.top-gap-Math.min(pop.scrollHeight,maxHeight)) : rect.bottom+gap;
      const left = Math.max(edge, Math.min(rect.left, innerWidth-pop.offsetWidth-edge));
      setPosition(previous => previous.left===left && previous.top===top && previous.maxHeight===maxHeight &&
        previous.side===(flip?"above":"below") ? previous : {left,top,maxHeight,side:flip?"above":"below"});
    }
    place();
    addEventListener("resize",place);
    addEventListener("scroll",place,true);
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(place);
    if (panel.current) observer?.observe(panel.current);
    return () => {observer?.disconnect(); removeEventListener("resize",place); removeEventListener("scroll",place,true);};
  },[open,layout]);
  useEffect(() => {
    if (!open) return;
    panel.current?.focus({preventScroll:true});
    function dismiss(event: Event) {
      if (event.target instanceof Node && !panel.current?.contains(event.target) && !trigger.current?.contains(event.target)) close();
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") {event.preventDefault(); event.stopPropagation(); close(true);}
    }
    document.addEventListener("pointerdown",dismiss,true);
    document.addEventListener("focusin",dismiss);
    document.addEventListener("keydown",escape,true);
    return () => {
      document.removeEventListener("pointerdown",dismiss,true);
      document.removeEventListener("focusin",dismiss);
      document.removeEventListener("keydown",escape,true);
      wheelPointer.current = null;
    };
  },[open]);

  function point(event: PointerEvent<HTMLDivElement>) {
    const target = event.currentTarget, rect = target.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    if (layout === "spectrum" || layout === "square") {
      const x = Math.max(0,Math.min(1,(event.clientX-rect.left)/rect.width));
      const y = 1-Math.max(0,Math.min(1,(event.clientY-rect.top)/rect.height));
      if (layout === "spectrum") select({h:Math.min(359.999,x*360),s:y*100,l:color.l});
      else {
        const l = y*(1-x/2);
        const s = l===0 || l===1 ? 0 : (y-l)/Math.min(l,1-l);
        select({h:color.h,s:Math.min(1,s)*100,l:l*100});
      }
      return;
    }
    const x = (event.clientX-rect.left-rect.width/2)/(rect.width/2), y = (event.clientY-rect.top-rect.height/2)/(rect.height/2);
    const s = Math.min(1,Math.hypot(x,y));
    const h = s < .01 ? color.h : (Math.atan2(y,x)*180/Math.PI+360)%360;
    select({h,s:s*100,l:color.l});
  }
  function setSaved(colors: string[]) {
    if (savedColors === undefined) setStored(colors);
    onSavedColorsChange?.(colors);
  }
  function grid(items: readonly string[], savedGrid = false) {
    const swatches = [...new Set(items.map(entry=>parsePickerColor(entry)).filter((entry): entry is HslColor => !!entry)
      .map(entry=>formatColor(entry,"hex")))];
    return <div className="di-color-grid" role="group" aria-label={savedGrid?"Saved colors":"Preset colors"}>
      {swatches.map(entry=><button key={entry} type="button" aria-label={(savedGrid?"Saved ":"Preset ")+entry}
        aria-pressed={entry===hex} title={entry} style={{background:entry}}
        onClick={()=>select(parsePickerColor(entry)!)} />)}
    </div>;
  }
  const theta = color.h*Math.PI/180;
  const l = color.l/100;
  const brightness = l+(color.s/100)*Math.min(l,1-l);
  const squareX = brightness===0 ? 0 : 200*(brightness-l)/brightness;
  const light = `${color.l}%`;
  const neutral = `hsl(0 0% ${light})`;
  const spectrum = `linear-gradient(to top,${neutral},transparent),linear-gradient(to right,${[0,60,120,180,240,300,360].map(h=>`hsl(${h} 100% ${light})`).join(",")})`;
  const square = `linear-gradient(to top,#000,transparent),linear-gradient(to right,#fff,hsl(${color.h} 100% 50%))`;
  const marker = layout==="square" ? {left:squareX+"%",top:(1-brightness)*100+"%"}
    : layout==="spectrum" ? {left:color.h/3.6+"%",top:100-color.s+"%"}
    : {left:50+Math.cos(theta)*color.s/2+"%",top:50+Math.sin(theta)*color.s/2+"%"};
  const currentSaved = saved.find(entry => {
    const match=parsePickerColor(entry);
    return match && formatColor(match,"hex")===hex;
  });
  return <>
    <button id={id} ref={trigger} type="button" className="di-color-trigger" data-layout={layout} disabled={disabled}
      aria-label={label+": "+text} aria-describedby={describedBy} aria-haspopup="dialog" aria-expanded={open}
      aria-controls={open?panelId:undefined} title={text} style={{background:hex}}
      onClick={()=>{if(open)close(); else setOpened(true);}} />
    {open && createPortal(
      <div ref={panel} id={panelId} className="di-color-popover" role="dialog" tabIndex={-1}
        aria-label={"Choose "+label.toLowerCase()} data-placement={position.side} data-layout={layout}
        style={{left:position.left,top:position.top,maxHeight:position.maxHeight}}>
        <div className="di-color-head"><strong>{label}</strong><button type="button" onClick={()=>close(true)}>Done</button></div>
        {layout!=="compact" && <div className={layout==="wheel" ? "di-color-wheel" : "di-color-plane di-color-"+layout} aria-hidden="true"
          style={layout==="wheel" ? undefined : {backgroundImage:layout==="square" ? square : spectrum}}
          onPointerDown={event=>{if(event.button!==0 || wheelPointer.current!==null)return; event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); wheelPointer.current=event.pointerId; point(event);}}
          onPointerMove={event=>{if(wheelPointer.current===event.pointerId)point(event);}}
          onLostPointerCapture={()=>{wheelPointer.current=null;}}>
          <span style={{...marker,background:hex}} />
        </div>}
        {(["h","s","l"] as const).map((key,index)=>{
          const fieldLabel = ["Hue","Saturation","Lightness"][index];
          return <div className="di-color-channel" key={key}><label htmlFor={panelId+key}>{fieldLabel}</label>
            <NumberSlider id={panelId+key} min={0} max={key==="h"?359:100} value={key==="h" ? Math.min(359,Math.round(color.h)) : Math.round(color[key])}
              onChange={next=>select({...color,[key]:next})} /></div>;
        })}
        <div className="di-color-format">
          <select aria-label="Color format" value={format} onChange={event=>{
            const next=event.currentTarget.value as ColorFormat;
            setSelectedFormat(next); setEditing(null); setInvalid(false); onChange(formatColor(color,next));
          }}>{options.map(option=><option key={option} value={option}>{option.toUpperCase()}</option>)}</select>
          <input aria-label="Color value" value={editing??text} aria-invalid={invalid||undefined}
            onChange={event=>{setEditing(event.currentTarget.value);setInvalid(false);}}
            onBlur={()=>{if(editing!==null){const next=parsePickerColor(editing);if(next)select(next);else setEditing(null);}}}
            onKeyDown={event=>{if(event.key==="Enter"){event.preventDefault();const next=parsePickerColor(editing??text);if(next)select(next);else setInvalid(true);}}} />
        </div>
        {invalid && <small role="alert">Enter a valid hex, RGB or HSL color.</small>}
        {presets.length>0 && <div><strong>Presets</strong>{grid(presets)}</div>}
        <div><strong>Saved colors</strong>{grid(saved,true)}
          {(savedColors===undefined || onSavedColorsChange) && <button type="button"
            onClick={()=>setSaved(currentSaved?saved.filter(entry=>entry!==currentSaved):[...saved,hex])}>
            {currentSaved?"Remove current color":"Save current color"}
          </button>}
        </div>
      </div>, trigger.current?.closest("dialog[open]") ?? document.body)}
  </>;
}
