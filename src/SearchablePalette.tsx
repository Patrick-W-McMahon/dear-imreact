import {useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject} from "react";
import {normalizeSearchText} from "./searchText.js";

export interface SearchablePaletteItem {
  /** Stable, nonempty ID unique across all groups. */
  id: string;
  label: string;
  keywords?: readonly string[];
  description?: string;
  disabled?: boolean;
  icon?: ReactNode;
}

export interface SearchablePaletteGroup {
  /** Stable ID unique across groups. */
  id: string;
  label?: string;
  items: readonly SearchablePaletteItem[];
}

export interface SearchablePaletteProps {
  label: string;
  groups: readonly SearchablePaletteGroup[];
  /** The host owns activation and, if applicable, closing its dialog. */
  onActivate: (id: string) => void;
  /** Escape delegates dismissal to the host, or clears the search if omitted. */
  onEscape?: () => void;
  placeholder?: string;
  emptyMessage?: string;
  formatResultCount?: (count: number) => string;
  autoFocus?: boolean;
  /** Optional reference for a host dialog to place initial focus. */
  inputRef?: RefObject<HTMLInputElement>;
  className?: string;
}

/** Match every query word across the item's label, description, keywords and group. */
export function filterSearchablePalette(groups: readonly SearchablePaletteGroup[], query: string) {
  const terms = normalizeSearchText(query).trim().split(/\s+/u).filter(Boolean);
  return groups.map(group => ({...group, items: group.items.filter(item => {
    if (!terms.length) return true;
    const fields = [item.label, item.description ?? "", group.label ?? "", ...(item.keywords ?? [])]
      .map(normalizeSearchText);
    return terms.every(term => fields.some(field => field.includes(term)));
  })})).filter(group => group.items.length > 0);
}

/** Inline, grouped action picker. Mount it inside a host dialog if a modal is needed. */
export function SearchablePalette({
  label, groups, onActivate, onEscape, placeholder = "Search",
  emptyMessage = "No matching items", formatResultCount = n => n === 1 ? "1 result" : n + " results",
  autoFocus = false, inputRef, className,
}: SearchablePaletteProps) {
  const scope = useId();
  const listId = scope + "-results";
  const internalInput = useRef<HTMLInputElement>(null);
  const input = inputRef ?? internalInput;
  const activeNode = useRef<HTMLLIElement>(null);
  const [query, setQuery] = useState("");
  const [preferredId, setPreferredId] = useState<string | null>(null);
  const visible = filterSearchablePalette(groups, query);
  const all = visible.flatMap(group => group.items);
  const enabled = all.filter(item => !item.disabled);
  const active = enabled.find(item => item.id === preferredId) ?? enabled[0];
  const activeIndex = active ? all.indexOf(active) : -1;

  useEffect(() => {
    if (input.current?.ownerDocument.activeElement === input.current) {
      activeNode.current?.scrollIntoView({block: "nearest"});
    }
  }, [active?.id, input, query]);

  function handleKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (!enabled.length) return;
      event.preventDefault();
      const i = enabled.indexOf(active!);
      const step = event.key === "ArrowDown" ? 1 : -1;
      setPreferredId(enabled[(i + step + enabled.length) % enabled.length].id);
    } else if (event.key === "Enter" && !event.repeat) {
      // Do not submit an enclosing form when the search has focus.
      event.preventDefault();
      if (active) onActivate(active.id);
    } else if (event.key === "Escape" && (onEscape || query)) {
      event.preventDefault();
      event.stopPropagation();
      if (onEscape) onEscape();
      else {setQuery(""); setPreferredId(null);}
    } else if (event.key === "Enter") {
      event.preventDefault();
    }
  }

  let nextIndex = 0;
  return <div className={["di-searchable-palette", className].filter(Boolean).join(" ")}>
    <input ref={input} type="text" role="combobox" autoComplete="off" autoFocus={autoFocus}
      aria-label={label} aria-expanded="true" aria-autocomplete="list" aria-controls={listId}
      aria-activedescendant={activeIndex < 0 ? undefined : listId + "-" + activeIndex}
      placeholder={placeholder} value={query}
      onChange={event => {setQuery(event.currentTarget.value); setPreferredId(null);}}
      onKeyDown={handleKey} />
    <div role="status" aria-live="polite" className="di-searchable-palette-status">
      {all.length ? formatResultCount(all.length) : emptyMessage}
    </div>
    <div id={listId} role="listbox" aria-label={label + " results"} className="di-searchable-palette-results">
      {visible.map((group, groupIndex) => <div key={group.id} role="group"
        aria-labelledby={group.label ? scope + "-group-" + groupIndex : undefined}>
        {group.label && <div id={scope + "-group-" + groupIndex} className="di-searchable-palette-group">{group.label}</div>}
        <ul role="presentation">{group.items.map(item => {
          const index = nextIndex++;
          return <li key={item.id} id={listId + "-" + index} role="option"
            aria-disabled={item.disabled || undefined} aria-selected={index === activeIndex}
            ref={index === activeIndex ? activeNode : undefined}
            onMouseDown={event => event.preventDefault()}
            onClick={() => {if (!item.disabled) {setPreferredId(item.id); onActivate(item.id);}}}>
            {item.icon != null && <span aria-hidden="true">{item.icon}</span>}
            <span>{item.label}{item.description && <small>{item.description}</small>}</span>
          </li>;
        })}</ul>
      </div>)}
    </div>
  </div>;
}
