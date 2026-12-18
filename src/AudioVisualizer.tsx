import type { CSSProperties, ReactNode } from "react";

export interface AudioVisualizerFrame {
  /** Normalized frequency magnitudes, low to high (0 to 1). */
  spectrum?: ArrayLike<number>;
  /** Normalized time-domain samples (-1 to 1). */
  waveform?: ArrayLike<number>;
  /** Optional loudness override (0 to 1), primarily for voice. */
  level?: number;
}
export type AudioVisualizerPreset = (frame: AudioVisualizerFrame) => ReactNode;

function clamp(value: number, min = 0, max = 1): number {
  return Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : 0;
}

function read(data: ArrayLike<number> | undefined, t: number, min = 0): number {
  if (!data?.length) return 0;
  const i = t * (data.length - 1);
  const n = Math.floor(i);
  const a = clamp(data[n], min);
  return a + (clamp(data[Math.min(n + 1, data.length - 1)], min) - a) * (i - n);
}

function series(count: number, draw: (i: number, t: number) => ReactNode) {
  return Array.from({length: count}, (_, i) => draw(i, i / (count - 1)));
}

function waveform(frame: AudioVisualizerFrame, scale = 41, offset = 50) {
  return series(120, (_, t) => (t * 300).toFixed(2) + "," +
    (offset - scale * read(frame.waveform, t, -1)).toFixed(2)).join(" ");
}

function voiceLevel(frame: AudioVisualizerFrame) {
  if (frame.level != null) return clamp(frame.level);
  if (frame.waveform?.length) {
    let power = 0;
    for (let i = 0; i < 64; i++) power += read(frame.waveform, i / 63, -1) ** 2;
    return clamp(Math.sqrt(power / 64) * 2.6);
  }
  let sum = 0;
  for (let i = 0; i < 20; i++) sum += read(frame.spectrum, i / 40);
  return clamp(sum * .085);
}

function meterColor(position: number) {
  return position < .61 ? "var(--di-audio-low, #51e192)" :
    position < .86 ? "var(--di-audio-mid, #ffd45a)" : "var(--di-audio-high, #ff596e)";
}

function seriesPower(waveform: ArrayLike<number>) {
  let power = 0;
  for (let i = 0; i < 64; i++) power += read(waveform, i / 63, -1) ** 2;
  return power / 64;
}


function renderLevelMeter(frame: AudioVisualizerFrame, vertical = false) {
  const level = clamp(frame.level ?? (frame.waveform?.length
    ? Math.sqrt(seriesPower(frame.waveform))
    : voiceLevel(frame)));
  return <g>{series(36, (i, t) => <rect key={i}
    x={vertical ? 132 : 8 + i * 8} y={vertical ? 94 - i * 2.55 : 33}
    width={vertical ? 36 : 5} height={vertical ? 1.8 : 34} rx={vertical ? .6 : 1.5}
    fill={meterColor(t)} opacity={level > i / 36 ? 1 : .18}/>)}</g>;
}

const presets = {
  "retro-bars": ({spectrum}) => <g fill="currentColor">{series(28, (i, t) => {
    const steps = Math.round(read(spectrum, t) * 15);
    return <g key={i}>{Array.from({length: steps + 1}, (_, j) =>
      <rect key={j} x={4 + i * 10.5} y={95 - j * 6} width="8" height="3.7"
        opacity={j === steps ? 1 : .45 + j * .028}/>)}</g>;
  })}</g>,
  "retro-traffic": ({spectrum}) => <g>{series(28, (i, t) => {
    const steps = Math.round(read(spectrum, t) * 15);
    return <g key={i}>{Array.from({length: steps + 1}, (_, j) =>
      <rect key={j} x={4 + i * 10.5} y={95 - j * 6} width="8" height="3.7"
        fill={meterColor(j / 15)} opacity={j === steps ? 1 : .79}/>)}</g>;
  })}</g>,
  "level-meter": frame => renderLevelMeter(frame),
  "level-meter-vertical": frame => renderLevelMeter(frame, true),
  oscilloscope: frame => <g stroke="currentColor" fill="none">
    <path d="M0 25H300M0 50H300M0 75H300M50 0V100M100 0V100M150 0V100M200 0V100M250 0V100" opacity=".2" />
    <polyline points={waveform(frame)} strokeWidth="6" opacity=".17"/>
    <polyline points={waveform(frame)} strokeWidth="1.8"/>
  </g>,
  "voice-pulse": frame => {
    const level = voiceLevel(frame);
    return <g fill="currentColor">{series(33, (i, t) => {
      const center = Math.sin(t * Math.PI);
      const mag = read(frame.spectrum, Math.abs(2*t-1) * .7);
      const height = 2 + 87 * level * (center ** 1.35) * (.37 + .63 * mag);
      return <rect key={i} x={5 + i * 9} y={50-height/2} width="4.8" height={height}
        rx="2.4" opacity={.16 + .84 * (center ** .8)}/>;
    })}</g>;
  },
  "radial-spectrum": ({spectrum}) => <g stroke="currentColor" strokeWidth="2">
    <circle cx="150" cy="50" r="19" fill="none" opacity=".23"/>
    {series(48, (i, t) => {
      const a = (i / 48) * Math.PI * 2 - Math.PI / 2;
      const r = 21 + 25 * read(spectrum, t);
      return <line key={i} x1={150+21*Math.cos(a)} x2={150+r*Math.cos(a)}
        y1={50+21*Math.sin(a)} y2={50+r*Math.sin(a)} opacity={.25+.75*read(spectrum,t)}/>;
    })}
  </g>,
  "radial-traffic": ({spectrum}) => <g strokeWidth="2" fill="none">
    <circle cx="150" cy="50" r="19" stroke="currentColor" opacity=".23"/>
    {series(48, (i, t) => {
      const angle = i * Math.PI / 24 - Math.PI / 2;
      const amplitude = read(spectrum, t);
      const point = (f: number) => [150 + (21 + 25*f)*Math.cos(angle), 50 + (21 + 25*f)*Math.sin(angle)];
      return <g key={i}>{[[0,.61],[.61,.86],[.86,1]].map(([low, high], zone) => {
        if (amplitude <= low) return null;
        const [x1,y1] = point(low), [x2,y2] = point(Math.min(amplitude, high));
        return <line key={zone} x1={x1} y1={y1} x2={x2} y2={y2} stroke={meterColor((low+high)/2)}/>;
      })}</g>;
    })}
  </g>,

  "neon-ambience": frame => <g fill="none" stroke="currentColor">
    {series(5, (i, t) => <ellipse key={i} cx={150+58*read(frame.waveform,t,-1)} cy="50"
      rx={24+i*13+45*voiceLevel(frame)} ry={8+i*3+22*read(frame.spectrum,t)}
      transform={"rotate("+(-26+i*13)+" 150 50)"} opacity={.2+t*.55}/>)}
  </g>,
  "particle-field": frame => <g fill="currentColor">{series(80, (i,t) => {
    const a = i * 2.39996;
    const mag = read(frame.spectrum, t);
    const radius = (9 + (i % 13) * 2.3) * (1+mag*.38);
    return <circle key={i} cx={150+2.8*radius*Math.cos(a)} cy={50+radius*Math.sin(a)}
      r={.6+2.1*mag} opacity={.2+.8*mag}/>;
  })}</g>,
  "dot-plane": frame => <g fill="currentColor">{series(8, (row, depth) => <g key={row}>
    {series(21, (column,t) => {
      const mag = read(frame.spectrum, t);
      return <circle key={column} cx={150+(t-.5)*(62+225*depth)}
        cy={30+63*depth-mag*(9+22*depth)} r={.65+depth*1.2} opacity={.22+depth*.7}/>;
    })}
  </g>)}</g>,
  "perspective-wave": frame => <g fill="none" stroke="currentColor">
    {series(15, (i, depth) => {
      const span = 24 + 271 * depth;
      const horizon = 19 + 74 * depth ** 1.7;
      const points = series(88, (_, t) => {
        const u = (t + i * .033) % 1;
        const wave = read(frame.waveform, u, -1);
        // Taper toward each edge so the wake stays within the stage.
        const ripple = wave * Math.sin(Math.PI * t) * (3 + 27 * depth);
        return (150 + (t - .5) * span).toFixed(2) + "," + (horizon - ripple).toFixed(2);
      }).join(" ");
      return <polyline key={i} points={points} strokeWidth={.55 + depth * .85} opacity={.22 + .78 * depth}/>;
    })}
  </g>,

  "mini-spectrum": ({spectrum}) => <g>{series(42, (i,t) => {
    const height = 4 + Math.round(82 * read(spectrum,t) / 4)*4;
    return <rect key={i} x={4+7*i} y={92-height} width="4.2" height={height}
      fill={"hsl("+Math.round(119-height*1.12)+" 87% 59%)"}/>;
  })}</g>,
  "neon-vortex": frame => {
    const level = voiceLevel(frame);
    return <g fill="none">{series(7, (r, ring) => {
      const points = series(101, (_,t) => {
        const a = t * Math.PI * 4 + ring * Math.PI * .92;
        const sample = read(frame.waveform, t, -1);
        const spread = 6 + t*25 + ring*8 + sample*(9+level*9);
        return (150 + Math.cos(a)*spread*2.35).toFixed(2)+","+
          (50 + Math.sin(a)*spread*.65).toFixed(2);
      }).join(" ");
      const color = "hsl("+Math.round(195 + ring*118 + level*40)+" 100% 68%)";
      return <g key={r} stroke={color}>
        <polyline points={points} opacity=".13" strokeWidth="4"/>
        <polyline points={points} opacity={.25+.64*level} strokeWidth="1.1"/>
      </g>;
    })}</g>;
  },

  spikes: frame => <g fill="currentColor">{series(23, (i,t) => {
    const x = 7+13*i;
    const height = 3+48*read(frame.spectrum,t);
    return <path key={i} d={"M"+(x-5)+" 50L"+x+" "+(50-height)+"L"+(x+5)+" 50L"+x+" "+(50+height)+"Z"}
      opacity={.38+.60*read(frame.spectrum,t)}/>;
  })}</g>,
} satisfies Record<string, AudioVisualizerPreset>;

export const audioVisualizerPresets = Object.freeze(presets);
export type AudioVisualizerPresetName = keyof typeof presets;
export interface AudioVisualizerProps {
  frame?: AudioVisualizerFrame;
  preset?: AudioVisualizerPresetName | AudioVisualizerPreset;
  /** Provide a name for informative graphics; omit for a decorative visualizer. */
  label?: string;
  className?: string;
  style?: CSSProperties;
}

export function AudioVisualizer({frame = {}, preset = "retro-bars", label, className, style}: AudioVisualizerProps) {
  const draw = typeof preset === "function" ? preset : (audioVisualizerPresets[preset] ?? audioVisualizerPresets["retro-bars"]);
  return <svg className={["di-audio-visualizer",className].filter(Boolean).join(" ")}
    viewBox="0 0 300 100" width="300" height="100" focusable="false"
    role={label ? "img" : undefined} aria-label={label}
    aria-hidden={label ? undefined : true} style={style}>
    {draw(frame)}
  </svg>;
}
