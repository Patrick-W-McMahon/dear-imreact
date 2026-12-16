import React, { useEffect, useId, useLayoutEffect, useRef, useState } from "react";

import { NavigationTitle } from "./NavigationTitle.js";

export interface MenuBarCommand {
  id: string;
  label: string;
  onAction: () => void;
  disabled?: boolean;
  checked?: boolean;
  icon?: React.ReactNode;
  /** Display hint only. The host application owns global shortcuts. */
  shortcut?: string;
}
export interface MenuBarSeparator {
  id: string;
  kind: "separator";
  label?: string;
}
export type MenuBarEntry = MenuBarCommand | MenuBarSeparator;
export interface MenuBarSection {
  id: string;
  label: string;
  items: readonly MenuBarEntry[];
  disabled?: boolean;
}
export interface MenuBarProps {
  sections: readonly MenuBarSection[];
  /** Optional display title before the first menu. */
  title?: string;
  label?: string;
  className?: string;
}
type Edge = "first" | "last";
const useMenuLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

function positionMenu(trigger: HTMLButtonElement, popup: HTMLElement) {
  const document = trigger.ownerDocument;
  const view = document.defaultView;
  if (!view) return;
  const viewport = view.visualViewport;
  const left = viewport?.offsetLeft ?? 0;
  const width = viewport?.width || document.documentElement.clientWidth;
  const gutter = Math.min(4, width / 2);
  const min = left + gutter;
  const max = left + width - gutter;
  popup.style.setProperty("--di-menu-available-width", `${Math.max(0, max - min)}px`);
  popup.style.removeProperty("--di-menu-shift");
  const anchor = trigger.getBoundingClientRect();
  const menu = popup.getBoundingClientRect();
  const rtl = view.getComputedStyle(trigger).direction === "rtl";
  const preferred = rtl ? anchor.right - menu.width : anchor.left;
  const alternate = rtl ? anchor.left : anchor.right - menu.width;
  const fits = (x: number) => x >= min && x + menu.width <= max;
  const start = Math.min(Math.max(min, max - menu.width),
    Math.max(min, fits(preferred) || !fits(alternate) ? preferred : alternate));
  const scale = popup.offsetWidth ? menu.width / popup.offsetWidth : 1;
  if (scale > 0 && Math.abs(start - menu.left) > 0.25) {
    popup.style.setProperty("--di-menu-shift", `${(start - menu.left) / scale}px`);
  }
}

/** One-level command menus with a single tab stop and arrow-key navigation. */
export function MenuBar({sections, title, label = "Application menu", className}: MenuBarProps) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const nextFocus = useRef<Edge | null>(null);
  const [focused, setFocused] = useState<string>();
  const [opened, setOpened] = useState<string>();
  const enabled = sections.filter(section => !section.disabled && section.items.some(item => "onAction" in item));
  const active = enabled.some(section => section.id === focused) ? focused : enabled[0]?.id;
  const openIndex = enabled.findIndex(section => section.id === opened);

  function trigger(sectionId: string) {
    return Array.from(root.current?.querySelectorAll<HTMLButtonElement>("[data-di-menu-trigger]") ?? [])
      .find(button => button.dataset.diMenuTrigger === sectionId);
  }
  function entries(sectionId: string) {
    const popup = trigger(sectionId)?.nextElementSibling;
    return Array.from(popup?.querySelectorAll<HTMLButtonElement>(".di-menu-command") ?? []);
  }
  function focusEdge(sectionId: string, edge: Edge) {
    const list = entries(sectionId);
    (edge === "first" ? list[0] : list.at(-1))?.focus();
  }
  useMenuLayoutEffect(() => {
    if (!opened) return;
    const button = trigger(opened);
    const popup = button?.nextElementSibling as HTMLElement | null | undefined;
    const view = button?.ownerDocument.defaultView;
    if (!button || !popup || !view) return;
    const update = () => positionMenu(button, popup);
    update();
    const viewport = view.visualViewport;
    const observer = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(update);
    observer?.observe(button);
    observer?.observe(popup);
    if (root.current) observer?.observe(root.current);
    view.addEventListener("resize", update);
    view.addEventListener("scroll", update, true);
    viewport?.addEventListener("resize", update);
    viewport?.addEventListener("scroll", update);
    return () => {
      observer?.disconnect();
      view.removeEventListener("resize", update);
      view.removeEventListener("scroll", update, true);
      viewport?.removeEventListener("resize", update);
      viewport?.removeEventListener("scroll", update);
    };
  }, [opened]);

  useEffect(() => {
    if (!opened || !nextFocus.current) return;
    const edge = nextFocus.current;
    nextFocus.current = null;
    focusEdge(opened, edge);
  }, [opened]);
  useEffect(() => {
    if (!opened || !root.current) return;
    const element = root.current;
    const document = element.ownerDocument;
    function dismiss(event: PointerEvent) {
      if (!element.contains(event.target as Node)) {
        nextFocus.current = null;
        setOpened(undefined);
      }
    }
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [opened]);

  function close(restore?: string) {
    nextFocus.current = null;
    setOpened(undefined);
    if (restore) trigger(restore)?.focus();
  }
  function open(sectionId: string, edge: Edge) {
    setFocused(sectionId);
    if (opened === sectionId) focusEdge(sectionId, edge);
    else {
      nextFocus.current = edge;
      setOpened(sectionId);
    }
  }
  function moveSection(sectionId: string, key: string, insidePopup: boolean) {
    const index = enabled.findIndex(section => section.id === sectionId);
    if (!enabled.length || index < 0) return;
    const next = key === "Home" ? 0 : key === "End" ? enabled.length - 1
      : (index + (key === "ArrowRight" ? 1 : -1) + enabled.length) % enabled.length;
    const target = enabled[next].id;
    if (insidePopup) open(target, "first");
    else {
      if (opened && opened !== target) close();
      trigger(target)?.focus();
    }
  }

  const menu = <div ref={root} className={["di-menubar", className].filter(Boolean).join(" ")}
    role="menubar" aria-label={label} onBlur={event => {
      if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) close();
    }}>
    {sections.map((section, index) => {
      const disabled = !enabled.includes(section);
      const visible = openIndex >= 0 && opened === section.id;
      const triggerId = id + "-trigger-" + index;
      const popupId = id + "-menu-" + index;
      return <div className="di-menu-section" role="none" key={section.id}>
        <button type="button" id={triggerId} className="di-menu-trigger" data-di-menu-trigger={section.id}
          role="menuitem" aria-haspopup="menu" aria-expanded={visible} aria-controls={popupId}
          disabled={disabled} tabIndex={active === section.id ? 0 : -1}
          onFocus={() => setFocused(section.id)} onClick={() => visible ? close(section.id) : open(section.id,"first")}
          onKeyDown={event => {
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              event.preventDefault();
              open(section.id, event.key === "ArrowDown" ? "first" : "last");
            } else if (["ArrowLeft","ArrowRight","Home","End"].includes(event.key)) {
              event.preventDefault();
              moveSection(section.id, event.key, false);
            } else if (event.key === "Escape" && opened) {
              event.stopPropagation();
              close(section.id);
            }
          }}>{section.label}</button>
        <div className="di-menu-popup" id={popupId} role="menu" aria-labelledby={triggerId} hidden={!visible}
          onKeyDown={event => {
            if (event.key === "Escape") {
              event.preventDefault();
              event.stopPropagation();
              close(section.id);
            } else if (event.key === "Tab") {
              // Put focus back at the single document tab stop before normal Tab.
              close(section.id);
            } else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
              event.preventDefault();
              moveSection(section.id, event.key, true);
            } else if (["ArrowDown","ArrowUp","Home","End"].includes(event.key)) {
              event.preventDefault();
              const list = entries(section.id);
              if (!list.length) return;
              if (event.key === "Home" || event.key === "End") {
                focusEdge(section.id, event.key === "Home" ? "first" : "last");
              } else {
                const index = list.indexOf(event.target as HTMLButtonElement);
                const next = index < 0 ? 0 : (index + (event.key === "ArrowDown" ? 1 : -1) + list.length) % list.length;
                list[next]?.focus();
              }
            }
          }}>
          {section.items.map(entry => "onAction" in entry
            ? <button key={entry.id} type="button" className="di-menu-command" role={entry.checked === undefined ? "menuitem" : "menuitemcheckbox"}
              tabIndex={-1} aria-checked={entry.checked} aria-disabled={entry.disabled || undefined}
              onClick={() => {
                if (entry.disabled) return;
                close(section.id);
                entry.onAction();
              }}>
              <span aria-hidden="true">{entry.checked ? "✓" : ""}</span>
              <span className={entry.icon === undefined ? undefined : "di-menu-icon"}>{entry.icon !== undefined && <span aria-hidden="true">{entry.icon}</span>}{entry.label}</span>
              {entry.shortcut && <kbd>{entry.shortcut}</kbd>}
            </button>
            : <div key={entry.id} role="separator" aria-label={entry.label} data-labeled={!!entry.label || undefined} className="di-menu-separator">{entry.label}</div>)}
        </div>
      </div>;
    })}
  </div>;
  return title?.trim() ? <div className="di-menubar-heading"><NavigationTitle title={title} />{menu}</div> : menu;
}
