import {useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode} from "react";

export interface SwitchProps {
  /** A stable, nonempty visible and accessible name. */
  label: string;
  checked: boolean;
  /** Immediate by default. Slide respects the reduced-motion preference. */
  animation?: "none" | "slide";
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  id?: string;
  className?: string;
  style?: CSSProperties;
  "aria-describedby"?: string;
}

export function Switch({label, checked, onCheckedChange, disabled, id, className, style, animation = "none", "aria-describedby": description}: SwitchProps) {
  return (
    <button id={id} type="button" className={["di-switch", className].filter(Boolean).join(" ")}
      style={style} data-animation={animation === "slide" ? "slide" : undefined} role="switch" aria-checked={checked} aria-describedby={description} disabled={disabled}
      onClick={() => onCheckedChange(!checked)}>
      <span className="di-switch-track" aria-hidden="true"><span className="di-switch-knob" /></span>
      <span className="di-switch-label">{label}</span>
      <span className="di-switch-state" aria-hidden="true">{checked ? "On" : "Off"}</span>
    </button>
  );
}

export interface ButtonGroupOption {
  id: string;
  label: string;
  /** Optional display content such as an icon. Do not put interactive elements here. */
  content?: ReactNode;
  disabled?: boolean;
}

interface ButtonGroupBaseProps {
  label: string;
  options: readonly ButtonGroupOption[];
  disabled?: boolean;
  orientation?: "horizontal" | "vertical";
  id?: string;
  className?: string;
  style?: CSSProperties;
  "aria-describedby"?: string;
}

export type ButtonGroupProps = ButtonGroupBaseProps & (
  | {mode?: "single"; value: string | null; onValueChange: (value: string) => void}
  | {mode: "multiple"; value: readonly string[]; onValueChange: (value: string[]) => void}
);

export function ButtonGroup(props: ButtonGroupProps) {
  const {label, disabled, options, orientation = "horizontal", id, className, style, "aria-describedby": description} = props;
  const single = props.mode !== "multiple";
  const seen = new Set<string>();
  const items = options.filter(option => option.id && !seen.has(option.id) && seen.add(option.id));
  const enabled = disabled ? [] : items.filter(option => !option.disabled);
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const [focused, setFocused] = useState<string | null>(null);
  const selected = single ? enabled.find(option => option.id === props.value)?.id : undefined;
  const tabStop = enabled.find(option => option.id === focused)?.id ?? selected ?? enabled[0]?.id;
  const checked = new Set(props.mode === "multiple" ? props.value : props.value === null ? [] : [props.value]);
  function choose(key: string) {
    if (props.mode === "multiple") {
      const next = new Set(props.value);
      if (next.has(key)) next.delete(key); else next.add(key);
      props.onValueChange(items.filter(item => next.has(item.id)).map(item => item.id));
    } else if (props.value !== key) props.onValueChange(key);
  }
  function move(event: KeyboardEvent<HTMLButtonElement>, key: string) {
    if (!single || enabled.length === 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const index = enabled.findIndex(option => option.id === key);
    if (index < 0) return;
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const direction = event.key === "ArrowUp" ? -1 : event.key === "ArrowDown" ? 1 :
      event.key === "ArrowLeft" ? (rtl ? 1 : -1) : event.key === "ArrowRight" ? (rtl ? -1 : 1) : 0;
    const nextIndex = event.key === "Home" ? 0 : event.key === "End" ? enabled.length - 1 :
      direction ? (index + direction + enabled.length) % enabled.length : -1;
    if (nextIndex < 0) return;
    event.preventDefault();
    const next = enabled[nextIndex].id;
    buttons.current.get(next)?.focus();
    choose(next);
  }
  return (
    <div id={id} className={["di-button-group", className].filter(Boolean).join(" ")} style={style}
      role={single ? "radiogroup" : "group"} aria-label={label} aria-describedby={description}
      aria-disabled={disabled || undefined} data-orientation={orientation}
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(null); }}>
      {items.map(option =>
        <button key={option.id}
          ref={node => { if (node) buttons.current.set(option.id, node); else buttons.current.delete(option.id); }}
          className="di-button-segment" type="button" aria-label={option.label}
          role={single ? "radio" : undefined} aria-checked={single ? checked.has(option.id) : undefined}
          aria-pressed={single ? undefined : checked.has(option.id)}
          tabIndex={single ? (option.id === tabStop ? 0 : -1) : undefined}
          disabled={disabled || option.disabled} onFocus={() => { if (single) setFocused(option.id); }}
          onClick={() => choose(option.id)} onKeyDown={event => move(event, option.id)}>
          <span className="di-button-segment-label">{option.content ?? option.label}</span>
        </button>
      )}
    </div>
  );
}

