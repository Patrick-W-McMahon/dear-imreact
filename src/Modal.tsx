import {useEffect, useId, useRef, type ReactNode, type RefObject, type PointerEvent} from "react";

export type ModalCloseReason = "escape" | "backdrop" | "close-button" | "native";
export interface ModalProps {
  open: boolean;
  onOpenChange: (open: boolean, reason: ModalCloseReason) => void;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  size?: "compact" | "standard" | "wide";
  closeOnBackdrop?: boolean;
  showClose?: boolean;
  initialFocusRef?: RefObject<HTMLElement>;
  className?: string;
}

/** A native modal dialog. The application controls whether it is open. */
export function Modal({
  open, onOpenChange, title, description, children, footer, size="standard",
  closeOnBackdrop=false, showClose=true, initialFocusRef, className,
}: ModalProps) {
  const dialog=useRef<HTMLDialogElement>(null);
  const opener=useRef<HTMLElement | null>(null);
  const managing=useRef(false);
  const backdropStart=useRef<number | null>(null);
  const titleId=useId(), descriptionId=useId();
  useEffect(()=>{
    const node=dialog.current;
    if(!open||!node)return;
    const focused=node.ownerDocument.activeElement;
    opener.current=focused instanceof HTMLElement ? focused : null;
    if(!node.open)node.showModal();
    managing.current=true;
    const initial=initialFocusRef?.current;
    if(initial&&node.contains(initial))initial.focus();
    return ()=>{
      managing.current=false;
      if(node.open)node.close();
      if(opener.current?.isConnected)opener.current.focus();
      opener.current=null;
      backdropStart.current=null;
    };
  },[open,initialFocusRef]);
  function outside(event: PointerEvent<HTMLDialogElement>) {
    if(event.target!==event.currentTarget)return false;
    const box=event.currentTarget.getBoundingClientRect();
    return event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom;
  }
  return (
    <dialog ref={dialog} aria-labelledby={titleId} aria-describedby={description ? descriptionId : undefined}
      aria-modal="true" className={["di-modal",className].filter(Boolean).join(" ")} data-size={size}
      onCancel={event=>{event.preventDefault();if(open)onOpenChange(false,"escape");}}
      onClose={event=>{if(managing.current&&!event.currentTarget.open)onOpenChange(false,"native");}}
      onPointerDown={event=>{backdropStart.current=closeOnBackdrop&&outside(event)?event.pointerId:null;}}
      onPointerUp={event=>{
        const started=backdropStart.current===event.pointerId;
        backdropStart.current=null;
        if(started&&closeOnBackdrop&&outside(event))onOpenChange(false,"backdrop");
      }} onPointerCancel={()=>{backdropStart.current=null;}}>
      <header className="di-modal-header">
        <h2 id={titleId}>{title}</h2>
        {showClose&&<button type="button" aria-label="Close dialog" className="di-modal-close"
          onClick={()=>onOpenChange(false,"close-button")}><svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M4 4l8 8m0-8-8 8"/></svg></button>}
      </header>
      <div className="di-modal-body">
        {description&&<p id={descriptionId} className="di-modal-description">{description}</p>}
        {children}
      </div>
      {footer&&<footer className="di-modal-footer">{footer}</footer>}
    </dialog>
  );
}
