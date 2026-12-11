import React, { useId, useRef, useState } from "react";

export interface RibbonCommand {
  id: string;
  label: string;
  onAction: () => void;
  icon?: React.ReactNode;
  disabled?: boolean;
  pressed?: boolean;
}
export interface RibbonGroup {
  id: string;
  label: string;
  commands: readonly RibbonCommand[];
}
export interface RibbonTab {
  id: string;
  label: string;
  groups: readonly RibbonGroup[];
  disabled?: boolean;
}
export interface RibbonProps {
  tabs: readonly RibbonTab[];
  /** Initially selected tab ID. Falls back to the first enabled tab. */
  defaultTab?: string;
  label?: string;
  className?: string;
}

/** Command ribbon with a roving tab list and labeled groups of native buttons. */
export function Ribbon({tabs, defaultTab, label = "Application ribbon", className}: RibbonProps) {
  const id = useId();
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const [selected, setSelected] = useState(defaultTab);
  const enabled = tabs.filter(tab => !tab.disabled);
  const active = enabled.find(tab => tab.id === selected)?.id ?? enabled[0]?.id;

  return <div className={["di-ribbon", className].filter(Boolean).join(" ")}>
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
    {tabs.map((tab, index) => <div key={tab.id} id={id + "-panel-" + index}
      role="tabpanel" aria-labelledby={id + "-tab-" + index} className="di-ribbon-panel"
      hidden={active !== tab.id} tabIndex={tab.groups.some(group => group.commands.some(command => !command.disabled)) ? undefined : 0}>
      {tab.groups.map(group => <div key={group.id} role="group" aria-label={group.label} className="di-ribbon-group">
        <div className="di-ribbon-commands">{group.commands.map(command =>
          <button key={command.id} type="button" className="di-ribbon-command" disabled={command.disabled}
            aria-pressed={command.pressed} onClick={command.onAction}>
            {command.icon !== undefined && <span aria-hidden="true" className="di-ribbon-icon">{command.icon}</span>}
            <span>{command.label}</span>
          </button>)}</div>
        <span aria-hidden="true" className="di-ribbon-group-title">{group.label}</span>
      </div>)}
    </div>)}
  </div>;
}
