import {useEffect, useId, useRef, useState, type CSSProperties} from "react";
import {createPortal} from "react-dom";

export interface SplitButtonItem {
  id: string;
  label: string;
  onSelect: () => void;
  disabled?: boolean;
}
export interface SplitButtonProps {
  label: string;
  onAction: () => void;
  items: readonly SplitButtonItem[];
  menuLabel?: string;
  disabled?: boolean;
  actionDisabled?: boolean;
  id?: string;
  className?: string;
  style?: CSSProperties;
}

const entries = (menu: HTMLElement) => [...menu.querySelectorAll<HTMLButtonElement>("button[role=menuitem]:not(:disabled)")];
const portalTokens = ["--di-split-bg", "--di-split-text", "--di-split-border", "--di-split-hover",
  "--di-split-focus", "--di-split-menu-bg", "--di-split-menu-text", "--di-split-menu-radius",
  "--di-split-menu-z", "--di-bg", "--di-text", "--di-border", "--di-surface", "--di-accent"];

export function SplitButton({label, onAction, items, menuLabel = label + " options", disabled, actionDisabled, id, className, style}: SplitButtonProps) {
  const uid = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const [direction, setDirection] = useState<"first" | "last" | null>(null);
  const canOpen = !disabled && items.some(item => !item.disabled);
  const open = direction !== null && canOpen;
  const doc = trigger.current?.ownerDocument;

  function close(restore: boolean) {
    setDirection(null);
    if (restore) trigger.current?.focus({preventScroll:true});
  }

  useEffect(() => {
    if (!canOpen && direction !== null) setDirection(null);
  }, [canOpen, direction]);

  useEffect(() => {
    const anchor = trigger.current, box = menu.current, win = doc?.defaultView;
    if (!open || !anchor || !box || !doc || !win) return;
    const theme = win.getComputedStyle(anchor);
    for (const token of portalTokens) {
      const value = theme.getPropertyValue(token);
      if (value) box.style.setProperty(token, value);
    }
    box.style.font = theme.font;
    box.dir = theme.direction === "rtl" ? "rtl" : "ltr";
    const place = () => {
      const gap = 6, a = anchor.getBoundingClientRect();
      const below = Math.max(0, win.innerHeight - a.bottom - gap * 2), above = Math.max(0, a.top - gap * 2);
      const flip = below < Math.min(160, box.scrollHeight) && above > below;
      box.style.maxHeight = Math.max(1, flip ? above : below) + "px";
      const b = box.getBoundingClientRect();
      const left = box.dir === "rtl" ? a.left : a.right - b.width;
      box.style.left = Math.max(gap, Math.min(left, win.innerWidth - b.width - gap)) + "px";
      box.style.top = Math.max(gap, flip ? a.top - b.height - gap : a.bottom + gap) + "px";
    };
    place();
    box.style.visibility = "visible";
    const items = entries(box);
    (direction === "last" ? items.at(-1) : items[0])?.focus({preventScroll:true});

    const outside = (event: PointerEvent) => {
      if (!box.contains(event.target as Node) && !anchor.contains(event.target as Node)) close(false);
    };
    const scrolled = (event: Event) => {
      if (event.target instanceof win.Node && !box.contains(event.target)) place();
    };
    const lostFocus = (event: FocusEvent) => {
      if (event.target !== anchor && !box.contains(event.target as Node)) close(false);
    };
    const resize = () => place();
    const blur = () => close(false);
    doc.addEventListener("pointerdown", outside, true);
    doc.addEventListener("focusin", lostFocus);
    doc.addEventListener("scroll", scrolled, true);
    win.addEventListener("resize", resize);
    win.addEventListener("blur", blur);
    return () => {
      doc.removeEventListener("pointerdown", outside, true);
      doc.removeEventListener("focusin", lostFocus);
      doc.removeEventListener("scroll", scrolled, true);
      win.removeEventListener("resize", resize);
      win.removeEventListener("blur", blur);
    };
  }, [open, direction, doc]);

  return <div id={id} className={["di-split-button", className].filter(Boolean).join(" ")} style={style}>
    <button type="button" className="di-split-primary" disabled={disabled || actionDisabled} onClick={onAction}>{label}</button>
    <button type="button" className="di-split-trigger" ref={trigger} disabled={!canOpen}
      aria-label={menuLabel} aria-haspopup="menu" aria-expanded={open} aria-controls={open ? uid : undefined}
      onClick={() => open ? close(false) : setDirection("first")}
      onKeyDown={event => {
        if(event.key === "ArrowDown" || event.key === "ArrowUp") {
          event.preventDefault();
          setDirection(event.key === "ArrowUp" ? "last" : "first");
        }
      }}>
      <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg>
    </button>
    {open && doc && createPortal(
      <div id={uid} className="di-split-menu" role="menu" aria-label={menuLabel} ref={menu}
        onKeyDown={event => {
          if (event.key === "Escape" || event.key === "Tab") {
            if (event.key === "Escape") {event.preventDefault(); event.stopPropagation();}
            close(true);
            return;
          }
          const items = entries(event.currentTarget), index = items.indexOf(doc.activeElement as HTMLButtonElement);
          const next = event.key === "Home" ? 0 : event.key === "End" ? items.length - 1 :
            event.key === "ArrowDown" ? (index + 1) % items.length :
            event.key === "ArrowUp" ? (index + items.length - 1) % items.length : -1;
          if (next >= 0) {event.preventDefault(); items[next]?.focus();}
        }}>
        {items.map(item => <button key={item.id} type="button" tabIndex={-1} role="menuitem" disabled={item.disabled}
          onClick={() => {close(true); item.onSelect();}}>{item.label}</button>)}
      </div>, trigger.current?.closest("dialog") ?? doc.body)}
  </div>;
}
