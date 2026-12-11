export type ColorFormat = "hex" | "rgb" | "hsl";
export type HslColor = {h:number; s:number; l:number};
type RGB = [number,number,number];

const normalize = (h: number) => (h % 360 + 360) % 360;
const clamp = (n: number, max: number) => Math.max(0, Math.min(max, n));
const round = (n: number) => Number(n.toFixed(2));

function toHsl([red,green,blue]: RGB): HslColor {
  const [r,g,b] = [red/255,green/255,blue/255];
  const lo = Math.min(r,g,b), hi = Math.max(r,g,b), delta = hi-lo, l = (hi+lo)/2;
  if (!delta) return {h:0,s:0,l:round(l*100)};
  const sector = hi === r ? (g-b)/delta : hi === g ? (b-r)/delta+2 : (r-g)/delta+4;
  return {h:round(normalize(sector*60)),s:round(delta/(1-Math.abs(2*l-1))*100),l:round(l*100)};
}
function toRgb({h,s,l}: HslColor): RGB {
  h = normalize(h)/30; s = clamp(s,100)/100; l = clamp(l,100)/100;
  function channel(n: number) {
    const k = (n+h)%12;
    return Math.round((l-s*Math.min(l,1-l)*Math.max(-1,Math.min(k-3,9-k,1)))*255);
  }
  return [channel(0),channel(8),channel(4)];
}
export function formatColor(color: HslColor, format: ColorFormat): string {
  if (format === "hsl") return "hsl("+round(normalize(color.h))+", "+round(clamp(color.s,100))+"%, "+round(clamp(color.l,100))+"%)";
  const rgb = toRgb(color);
  if (format === "rgb") return "rgb("+rgb.join(", ")+")";
  return "#"+rgb.map(n=>n.toString(16).padStart(2,"0")).join("");
}

/** Parses hex RGB and comma-separated rgb()/hsl(). Alpha is not supported. */
export function parsePickerColor(value: string): HslColor | undefined {
  const text = value.trim();
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(text)?.[1];
  if (hex) {
    const chars = hex.length === 3 ? [...hex].map(d=>d+d) : hex.match(/../g)!;
    return toHsl(chars.map(d=>parseInt(d,16)) as RGB);
  }
  const rgb = /^rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)$/i.exec(text);
  if (rgb) {
    const channels = rgb.slice(1).map(Number) as RGB;
    return channels.some(n=>n>255) ? undefined : toHsl(channels);
  }
  const hsl = /^hsl\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)%\s*,\s*(\d+(?:\.\d+)?)%\s*\)$/i.exec(text);
  if (!hsl) return undefined;
  const [h,s,l] = hsl.slice(1).map(Number);
  return Number.isFinite(h) && s<=100 && l<=100 ? {h:normalize(h),s,l} : undefined;
}
