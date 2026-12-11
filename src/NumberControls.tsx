import {useRef, useState, type CSSProperties, type PointerEvent} from "react";

export interface NumberControlProps {
  id?: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  "aria-label"?: string;
  "aria-describedby"?: string;
}

export function NumberInput({value, onChange, ...props}: NumberControlProps) {
  const [draft, setDraft] = useState<{text: string; committed: number} | null>(null);
  const displayed = draft && draft.committed === value ? draft.text : value;
  return <input {...props} type="number" value={displayed} onBlur={() => setDraft(null)}
    onChange={event => {
      const input = event.currentTarget;
      if (!Number.isFinite(input.valueAsNumber) || input.validity.rangeUnderflow || input.validity.rangeOverflow) {
        setDraft({text: input.value, committed: value});
      } else {
        setDraft(null);
        onChange(input.valueAsNumber);
      }
    }} />;
}

export interface NumberSliderProps extends NumberControlProps {
  min: number;
  max: number;
}

export function NumberSlider({value, min, max, onChange, ...props}: NumberSliderProps) {
  const fraction = max > min ? Math.max(0, Math.min(1, (value - min) / (max - min))) : 0;
  return (
    <div className="di-number-slider">
      <input {...props} type="range" min={min} max={max} value={value}
        style={{"--di-slider-position": fraction * 100 + "%"} as CSSProperties}
        onChange={event => onChange(event.currentTarget.valueAsNumber)} />
      <output aria-hidden="true">{value}</output>
    </div>
  );
}

export function NumberScrub({value, onChange, step = 1, ...props}: NumberControlProps) {
  const drag = useRef<{id: number; x: number; value: number} | null>(null);
  const increment = Number.isFinite(step) && step > 0 ? step : 1;
  function start(event: PointerEvent<HTMLDivElement>) {
    if (props.disabled || event.button !== 0 || drag.current) return;
    event.preventDefault();
    event.currentTarget.querySelector("input")?.focus({preventScroll: true});
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {id: event.pointerId, x: event.clientX, value};
  }
  function move(event: PointerEvent<HTMLDivElement>) {
    const origin = drag.current;
    if (!origin || origin.id !== event.pointerId || props.disabled) return;
    const ticks = Math.trunc((event.clientX - origin.x) / 5);
    const candidate = Number((origin.value + ticks * increment).toPrecision(14));
    if (!Number.isFinite(candidate)) return;
    const next = Math.min(props.max ?? Infinity, Math.max(props.min ?? -Infinity, candidate));
    if (next !== value) onChange(next);
  }
  function stop(event: PointerEvent<HTMLDivElement>) {
    if (drag.current?.id === event.pointerId) drag.current = null;
  }
  return (
    <div className="di-number-scrub" data-disabled={props.disabled || undefined}
      title="Drag left or right to adjust, or click to type"
      onPointerDown={start} onPointerMove={move} onPointerUp={stop}
      onPointerCancel={stop} onLostPointerCapture={stop}>
      <NumberInput {...props} value={value} step={increment} onChange={onChange} />
    </div>
  );
}

export function NumberDial({value, min, max, step = 1, onChange, ...props}: NumberSliderProps) {
  const drag = useRef<{id: number; x: number; y: number; value: number} | null>(null);
  const increment = Number.isFinite(step) && step > 0 ? step : 1;
  const fraction = max > min ? Math.max(0, Math.min(1, (value - min) / (max - min))) : 0;
  return (
    <div className="di-number-dial">
      <div className="di-number-dial-control">
        <span className="di-number-dial-knob" aria-hidden="true">
          <span style={{transform: "rotate(" + (-135 + fraction * 270) + "deg)"}} />
        </span>
        <input {...props} type="range" min={min} max={max} step={increment} value={value}
          title="Drag up or right to increase; arrow keys also work"
          onChange={event => onChange(event.currentTarget.valueAsNumber)}
          onPointerDown={event => {
            if (props.disabled || event.button !== 0 || drag.current) return;
            event.preventDefault();
            event.currentTarget.focus();
            event.currentTarget.setPointerCapture(event.pointerId);
            drag.current = {id: event.pointerId, x: event.clientX, y: event.clientY, value};
          }}
          onPointerMove={event => {
            const origin = drag.current;
            if (!origin || origin.id !== event.pointerId || props.disabled) return;
            const distance = event.clientX - origin.x + origin.y - event.clientY;
            const raw = origin.value + Math.trunc(distance / 4) * increment;
            const next = Math.max(min, Math.min(max, Number(raw.toPrecision(14))));
            if (Number.isFinite(next) && next !== value) onChange(next);
          }}
          onLostPointerCapture={() => {drag.current = null;}} />
      </div>
      <output aria-hidden="true">{value}</output>
    </div>
  );
}
