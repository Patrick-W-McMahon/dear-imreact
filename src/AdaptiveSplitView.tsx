import {useEffect, useId, useRef, useState, type ReactNode} from "react";

export type AdaptivePane = "primary" | "secondary";
export type AdaptiveSplitViewProps = {
  label: string;
  primary: {label: string; content: ReactNode};
  secondary: {label: string; content: ReactNode};
  activePane?: AdaptivePane;
  defaultActivePane?: AdaptivePane;
  onActivePaneChange?: (pane: AdaptivePane) => void;
  className?: string;
  phoneBreakpoint?: number;
  tabletBreakpoint?: number;
};

/** Keeps both host-owned panes mounted, including when a narrow layout hides one. */
export function AdaptiveSplitView({
  label, primary, secondary, activePane, defaultActivePane = "primary",
  onActivePaneChange, className, phoneBreakpoint = 600, tabletBreakpoint = 960,
}: AdaptiveSplitViewProps) {
  const uid = useId();
  const root = useRef<HTMLDivElement>(null);
  const primaryPane = useRef<HTMLElement>(null);
  const secondaryPane = useRef<HTMLElement>(null);
  const primaryButton = useRef<HTMLButtonElement>(null);
  const secondaryButton = useRef<HTMLButtonElement>(null);
  const previousFocus = useRef<AdaptivePane | null>(null);
  const [local, setLocal] = useState<AdaptivePane>(defaultActivePane);
  const [layout, setLayout] = useState<"compact" | "tablet" | "wide">("wide");
  const selected = activePane ?? local;
  const compact = layout === "compact";

  useEffect(() => {
    const node = root.current;
    if (!node) return;
    const phone = Number.isFinite(phoneBreakpoint) && phoneBreakpoint > 0 ? phoneBreakpoint : 600;
    const tablet = Math.max(phone, Number.isFinite(tabletBreakpoint) && tabletBreakpoint > 0 ? tabletBreakpoint : 960);
    const measure = (width: number) => setLayout(width < phone ? "compact" : width < tablet ? "tablet" : "wide");
    const sync = () => measure(node.clientWidth);
    sync();
    if (typeof ResizeObserver === "function") {
      const observer = new ResizeObserver(([entry]) => measure(entry.contentRect.width));
      observer.observe(node);
      return () => observer.disconnect();
    }
    window.addEventListener("resize", sync);
    return () => window.removeEventListener("resize", sync);
  }, [phoneBreakpoint, tabletBreakpoint]);

  useEffect(() => {
    const document = root.current?.ownerDocument;
    if (!compact || !document || document.activeElement !== document.body) return;
    if (previousFocus.current && previousFocus.current !== selected)
      (selected === "primary" ? primaryButton.current : secondaryButton.current)?.focus();
  }, [compact, selected]);

  function choose(next: AdaptivePane) {
    if (next === selected) return;
    if (activePane === undefined) setLocal(next);
    onActivePaneChange?.(next);
  }
  const panes = [
    ["primary", primary, primaryPane, primaryButton],
    ["secondary", secondary, secondaryPane, secondaryButton],
  ] as const;

  return <div ref={root} role="group" aria-label={label}
    className={["di-adaptive-split-view", className].filter(Boolean).join(" ")} data-layout={layout}
    onFocusCapture={e => {
      previousFocus.current = primaryPane.current?.contains(e.target) ? "primary" :
        secondaryPane.current?.contains(e.target) ? "secondary" : null;
    }}
    onBlurCapture={e => {
      if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) previousFocus.current = null;
    }}>
    <div className="di-adaptive-split-switch" role="group" aria-label="Choose pane" hidden={!compact}>
      {panes.map(([key, pane, , button]) => <button key={key} ref={button} type="button"
        aria-controls={uid + "-" + key} aria-pressed={selected === key} onClick={() => choose(key)}>
        {pane.label}
      </button>)}
    </div>
    <div className="di-adaptive-split-panes">
      {panes.map(([key, pane, node]) => <section key={key} ref={node} aria-label={pane.label}
        className="di-adaptive-split-pane" id={uid + "-" + key} hidden={compact && selected !== key}>
        {pane.content}
      </section>)}
    </div>
  </div>;
}
