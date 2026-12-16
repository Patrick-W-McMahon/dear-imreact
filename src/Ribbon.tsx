import React, { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { MenuBar, type MenuBarSection } from "./MenuBar.js";

import { NavigationTitle } from "./NavigationTitle.js";

export interface RibbonCommand {
  id: string;
  label: string;
  onAction: () => void;
  icon?: React.ReactNode;
  disabled?: boolean;
  pressed?: boolean;
  /** Compact grid cell or full-height primary tile. Omit for the standard ribbon button. */
  size?: "compact" | "large";
}
export interface RibbonGroup {
  id: string;
  label: string;
  commands: readonly RibbonCommand[];
  layout?: "grid";
  /** Number of compact rows in a grid group; defaults to three. */
  rows?: 2 | 3;
}
export interface RibbonTab {
  id: string;
  label: string;
  groups: readonly RibbonGroup[];
  disabled?: boolean;
}
export interface RibbonProps {
  tabs: readonly RibbonTab[];
  /** Optional display title before the first menu or tab. */
  title?: string;
  /** Initially selected tab ID. Falls back to the first enabled tab. */
  defaultTab?: string;
  label?: string;
  className?: string;
  /** Optional dropdown menus alongside (not inside) the tab list. */
  menuSections?: readonly MenuBarSection[];
  /** Scroll horizontally, or move whole trailing groups into an accessible More menu. Default: wrap. */
  overflow?: "scroll" | "menu";
}

/** Fit a prefix of complete groups, reserving More only when it is needed. */
export function fitRibbonGroups(width: number, groups: readonly number[], gap: number, more: number): number {
  if (groups.reduce((sum, group) => sum + group, 0) + Math.max(0, groups.length - 1) * gap <= width + 0.5) return groups.length;
  let used = more;
  let count = 0;
  for (const group of groups) {
    if (used + gap + group > width + 0.5) break;
    used += gap + group;
    count++;
  }
  return count;
}
const useRibbonLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

function ResponsiveRibbonPanel({tab, active, panelId, tabId, restoreTab}: {
  tab: RibbonTab; active: boolean; panelId: string; tabId: string; restoreTab: () => void;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const more = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(tab.groups.length);
  const visibleCount = Math.min(visible, tab.groups.length);
  const restore = useRef<{target: "more" | "tab"; visible: number}>();
  // Measure the same intrinsic widths whether commands are on the rail or off it.
  useRibbonLayoutEffect(() => {
    const box = panel.current, overflow = more.current;
    if (!active || !box || !overflow) return;
    const groups = Array.from(box.querySelectorAll<HTMLElement>(":scope > [data-ribbon-measured]"));
    const update = () => {
      const style = getComputedStyle(box);
      const width = box.getBoundingClientRect().width - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
        - parseFloat(style.borderLeftWidth) - parseFloat(style.borderRightWidth);
      if (width <= 0) return;
      const next = fitRibbonGroups(width, groups.map(group => group.getBoundingClientRect().width),
        parseFloat(style.columnGap) || 0, overflow.getBoundingClientRect().width);
      if (next === visibleCount) return;
      const focus = box.ownerDocument.activeElement;
      if (groups.slice(next).some(group => group.contains(focus))) restore.current = {target:"more",visible:next};
      if (overflow.contains(focus) && next === groups.length) restore.current = {target:"tab",visible:next};
      else if (overflow.contains(focus)) restore.current = {target:"more",visible:next};
      setVisible(next);
    };
    update();
    const view = box.ownerDocument.defaultView;
    const observer = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(update);
    if (observer) for (const element of [box, overflow, ...groups]) observer.observe(element);
    else view?.addEventListener("resize", update);
    return () => {
      observer?.disconnect();
      if (!observer) view?.removeEventListener("resize", update);
    };
  }, [active, tab.groups, visibleCount]);
  useRibbonLayoutEffect(() => {
    if (!active || !restore.current || restore.current.visible !== visibleCount) return;
    if (restore.current.target === "tab") restoreTab();
    else more.current?.querySelector<HTMLButtonElement>(".di-menu-trigger")?.focus({preventScroll:true});
    restore.current = undefined;
  }, [active, visibleCount, restoreTab]);
  const tail = tab.groups.slice(visibleCount);
  const items = tail.flatMap(group => [
    {id: JSON.stringify([group.id]), kind: "separator" as const, label: group.label},
    ...group.commands.map(command => ({id: JSON.stringify([group.id,command.id]), label:command.label,
      onAction:command.onAction, icon:command.icon, checked:command.pressed, disabled:command.disabled}))
  ]);
  return <div ref={panel} id={panelId} role="tabpanel" aria-labelledby={tabId}
    className="di-ribbon-panel" data-overflow="menu" hidden={!active}
    tabIndex={tab.groups.some(group => group.commands.some(command => !command.disabled)) ? undefined : 0}>
    {tab.groups.map((group, index) => <RibbonGroupView key={group.id} group={group} measured hidden={index >= visibleCount}/>)}
    <div ref={more} className="di-ribbon-more" data-ribbon-overflow-hidden={!tail.length || undefined}
      aria-hidden={!tail.length || undefined}>
      {tail.length ? <MenuBar label="Overflow commands" sections={[{id:"overflow",label:"More",items}]} /> :
        <div className="di-menubar"><div className="di-menu-section"><button type="button" className="di-menu-trigger" tabIndex={-1}>More</button></div></div>}
    </div>
  </div>;
}

function RibbonGroupView({group, measured, hidden}: {group: RibbonGroup; measured?: boolean; hidden?: boolean}) {
  return <div role="group" aria-label={group.label} className="di-ribbon-group"
    data-ribbon-measured={measured || undefined} data-ribbon-overflow-hidden={hidden || undefined} aria-hidden={hidden || undefined}>
    <div className="di-ribbon-commands" data-layout={group.layout} data-rows={group.rows === 2 ? 2 : 3}>{group.commands.map(command =>
      <button key={command.id} type="button" className="di-ribbon-command" data-size={command.size}
        disabled={command.disabled} tabIndex={hidden ? -1 : undefined} aria-pressed={command.pressed} onClick={command.onAction}>
        {command.icon !== undefined && <span aria-hidden="true" className="di-ribbon-icon">{command.icon}</span>}
        <span>{command.label}</span>
      </button>)}</div>
    <span aria-hidden="true" className="di-ribbon-group-title">{group.label}</span>
  </div>;
}

/** Command ribbon with a roving tab list and labeled groups of native buttons. */
export function Ribbon({tabs, defaultTab, title, label = "Application ribbon", className, menuSections, overflow}: RibbonProps) {
  const id = useId();
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const [selected, setSelected] = useState(defaultTab);
  const enabled = tabs.filter(tab => !tab.disabled);
  const active = enabled.find(tab => tab.id === selected)?.id ?? enabled[0]?.id;

  return <div className={["di-ribbon", className].filter(Boolean).join(" ")}>
    <div className={title?.trim() || menuSections?.length ? "di-ribbon-header" : undefined} style={!title?.trim() && !menuSections?.length ? {display:"contents"} : undefined}>
    <NavigationTitle title={title} />
    {!!menuSections?.length && <MenuBar sections={menuSections} className="di-ribbon-menu" label={label + " menu"} />}
    <div className="di-ribbon-tabs" role="tablist" aria-label={label}>
      {tabs.map((tab, index) => <button key={tab.id} type="button"
        ref={button => { if (button) buttons.current.set(tab.id, button); else buttons.current.delete(tab.id); }}
        id={id + "-tab-" + index} role="tab" aria-selected={active === tab.id}
        aria-controls={id + "-panel-" + index} disabled={tab.disabled} tabIndex={active === tab.id ? 0 : -1}
        onClick={() => setSelected(tab.id)} onKeyDown={event => {
          const current = enabled.indexOf(tab);
          if (current === -1) return;
          let next: number;
          switch (event.key) {
            case "ArrowRight": next = (current + 1) % enabled.length; break;
            case "ArrowLeft": next = (current - 1 + enabled.length) % enabled.length; break;
            case "Home": next = 0; break;
            case "End": next = enabled.length - 1; break;
            default: return;
          }
          event.preventDefault();
          const target = enabled[next].id;
          setSelected(target);
          buttons.current.get(target)?.focus();
        }}>{tab.label}</button>)}
    </div>
    </div>
    {tabs.map((tab, index) => overflow === "menu" ?
      <ResponsiveRibbonPanel key={tab.id} tab={tab} active={active === tab.id}
        panelId={id + "-panel-" + index} tabId={id + "-tab-" + index}
        restoreTab={() => buttons.current.get(tab.id)?.focus()} /> :
      <div key={tab.id} id={id + "-panel-" + index} role="tabpanel" aria-labelledby={id + "-tab-" + index}
        className="di-ribbon-panel" data-overflow={overflow} hidden={active !== tab.id}
        tabIndex={tab.groups.some(group => group.commands.some(command => !command.disabled)) ? undefined : 0}>
        {tab.groups.map(group => <RibbonGroupView key={group.id} group={group}/>)}
    </div>)}
  </div>;
}
