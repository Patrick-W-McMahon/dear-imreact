import * as React from "react";
import {
  activatePanel,
  addPanel,
  createLayout,
  movePanel,
  removePanel,
  type InsertOptions,
} from "./model.js";
import { parseLayout, serializeLayout } from "./serialize.js";
import type { DockLayout, DropTarget, PanelId } from "./types.js";

export interface DockLayoutState {
  layout: DockLayout;
  setLayout: React.Dispatch<React.SetStateAction<DockLayout>>;
  /** Pass to `<DockArea onLayoutChange>`. */
  onLayoutChange: (layout: DockLayout) => void;
  addPanel(panelId: PanelId, target?: DropTarget, options?: InsertOptions): void;
  closePanel(panelId: PanelId): void;
  activatePanel(panelId: PanelId): void;
  movePanel(panelId: PanelId, target: DropTarget, options?: InsertOptions): void;
}

/**
 * Holds a layout in React state with handy commands, for use with a
 * controlled `<DockArea layout={...} onLayoutChange={...}>`.
 */
export function useDockLayout(initial: DockLayout | (() => DockLayout) = () => createLayout(null)): DockLayoutState {
  const [layout, setLayout] = React.useState<DockLayout>(initial);
  const commands = React.useMemo(
    () => ({
      onLayoutChange: (l: DockLayout) => setLayout(l),
      addPanel: (id: PanelId, target?: DropTarget, o?: InsertOptions) => setLayout((l) => addPanel(l, id, target, o)),
      closePanel: (id: PanelId) => setLayout((l) => removePanel(l, id)),
      activatePanel: (id: PanelId) => setLayout((l) => activatePanel(l, id)),
      movePanel: (id: PanelId, target: DropTarget, o?: InsertOptions) => setLayout((l) => movePanel(l, id, target, o)),
    }),
    [],
  );
  return { layout, setLayout, ...commands };
}

export interface PersistentLayoutOptions {
  /** Panels the app knows; others are dropped from a saved layout. */
  knownPanels?: Iterable<PanelId>;
  /** Defaults to `localStorage` in the browser. */
  storage?: Pick<Storage, "getItem" | "setItem" | "removeItem">;
}

/**
 * Like `useDockLayout`, but saved to storage under `key` and restored on the
 * next visit. Safe for server rendering: the first render always uses
 * `initial`, and the saved layout loads after mount.
 */
export function usePersistentLayout(
  key: string,
  initial: DockLayout | (() => DockLayout),
  options: PersistentLayoutOptions = {},
): DockLayoutState & { reset(): void } {
  const state = useDockLayout(initial);
  const initialRef = React.useRef(initial);
  const loaded = React.useRef(false);
  const optionsRef = React.useRef(options);
  optionsRef.current = options;

  const getStorage = () => {
    if (optionsRef.current.storage) return optionsRef.current.storage;
    try {
      return typeof window !== "undefined" ? window.localStorage : undefined;
    } catch {
      return undefined; // storage can be blocked by privacy settings
    }
  };

  const { setLayout } = state;
  React.useEffect(() => {
    const storage = getStorage();
    const saved = storage?.getItem(key);
    if (saved) {
      const parsed = parseLayout(saved, { knownPanels: optionsRef.current.knownPanels });
      if (parsed.root || parsed.floating.length) setLayout(parsed);
    }
    loaded.current = true;
  }, [key, setLayout]);

  React.useEffect(() => {
    if (!loaded.current) return;
    try {
      getStorage()?.setItem(key, serializeLayout(state.layout));
    } catch {
      // Quota or privacy errors shouldn't break the app.
    }
  }, [key, state.layout]);

  const reset = React.useCallback(() => {
    try {
      getStorage()?.removeItem(key);
    } catch {
      /* ignore */
    }
    const init = initialRef.current;
    setLayout(typeof init === "function" ? init() : init);
  }, [key, setLayout]);

  return { ...state, reset };
}
