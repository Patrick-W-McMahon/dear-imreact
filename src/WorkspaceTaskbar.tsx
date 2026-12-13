import {useRef,type ReactNode,type KeyboardEvent} from "react";

export type WorkspaceTaskbarStatus = "closed" | "open" | "minimized";
export interface WorkspaceTaskbarItem {
  id: string;
  label: string;
  icon: ReactNode;
  windowId?: string;
  status?: WorkspaceTaskbarStatus;
  disabled?: boolean;
}
export interface WorkspaceTaskbarProps {
  items: readonly WorkspaceTaskbarItem[];
  activeId?: string;
  onActivate: (item: WorkspaceTaskbarItem) => void;
  label?: string;
  className?: string;
}
/** Controlled workspace app launcher/switcher. Does not own or create windows. */
export function WorkspaceTaskbar({items,activeId,onActivate,label="Workspace taskbar",className}:WorkspaceTaskbarProps) {
  const bar=useRef<HTMLElement>(null);
  function moveFocus(e:KeyboardEvent<HTMLButtonElement>) {
    if(e.altKey||e.ctrlKey||e.metaKey||!["ArrowLeft","ArrowRight","Home","End"].includes(e.key))return;
    const root=bar.current;if(!root)return;
    const targets=[...root.querySelectorAll<HTMLButtonElement>(".di-taskbar__app:not(:disabled)")];
    const i=targets.indexOf(e.currentTarget);if(i<0)return;
    const dir=root.ownerDocument.defaultView?.getComputedStyle(root).direction==="rtl"?-1:1;
    const next=e.key==="Home"?0:e.key==="End"?targets.length-1:(i+(e.key==="ArrowRight"?dir:-dir)+targets.length)%targets.length;
    e.preventDefault();e.stopPropagation();targets[next]?.focus();
  }
  return <nav ref={bar} className={["di-taskbar",className].filter(Boolean).join(" ")} aria-label={label}>
    {items.map(item=>{
      const status=item.status??"closed",active=item.id===activeId&&status==="open";
      const verb=status==="closed"?"Launch":status==="minimized"?"Restore":"Focus";
      return <button key={item.id} type="button" className="di-taskbar__app" data-di-taskbar-app={item.id}
        data-status={status} aria-label={verb+" "+item.label} aria-current={active?"true":undefined}
        aria-controls={item.windowId} title={verb+" "+item.label} disabled={item.disabled}
        onKeyDown={moveFocus} onClick={()=>onActivate(item)}>
        <span className="di-taskbar__icon" aria-hidden="true">{item.icon}</span>
        <span className="di-taskbar__label">{item.label}</span>
      </button>;
    })}
  </nav>;
}
