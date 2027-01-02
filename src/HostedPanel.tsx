import React, {useLayoutEffect, useRef} from "react";
import type {PanelDepot} from "./panelDepot.js";

export interface HostedPanelProps {
  depot: PanelDepot;
  name: string;
  className?: string;
}

/** Shows an existing DOM node while this slot is mounted, and parks it again on cleanup. */
export function HostedPanel({depot, name, className}: HostedPanelProps) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const slot = ref.current;
    if (!slot) return;
    depot.show(name, slot);
    return () => { depot.hide(name, slot); };
  }, [depot, name]);
  return <div className={className} ref={ref} data-hosted-panel={name} />;
}
