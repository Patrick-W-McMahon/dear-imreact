import {useEffect, useId, useRef, useState, type KeyboardEvent} from "react";

import {normalizeSearchText} from "./searchText.js";

export interface ComboboxOption {
  /** Unique submitted value. Use nonempty strings; the empty string means no selection. */
  value: string;
  label: string;
  disabled?: boolean;
}

export interface ComboboxProps {
  label: string;
  options: readonly ComboboxOption[];
  value: string;
  onChange: (value: string) => void;
  id?: string;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean;
}

/** Filters option labels while preserving their source order. */
export function filterComboboxOptions(options: readonly ComboboxOption[], query: string) {
  const search = normalizeSearchText(query.trim());
  return search ? options.filter(option => normalizeSearchText(option.label).includes(search)) : options;
}

/** A controlled single-select dropdown. Typing filters; it does not commit an arbitrary value. */
export function Combobox({
  label, options, value, onChange, id, disabled = false, placeholder = "Search options",
  className, "aria-describedby": describedBy, "aria-invalid": invalid,
}: ComboboxProps) {
  const scope = useId();
  const listId = scope + "-options";
  const input = useRef<HTMLInputElement>(null);
  const activeNode = useRef<HTMLLIElement>(null);
  const [opened, setOpened] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);
  const [activeValue, setActiveValue] = useState<string | null>(null);
  const open = opened && !disabled;
  const selected = options.find(option => option.value === value);
  const visible = filterComboboxOptions(options, draft ?? "");
  const enabled = visible.filter(option => !option.disabled);
  const activeOption = enabled.find(option => option.value === activeValue);
  const activeIndex = activeOption ? visible.indexOf(activeOption) : -1;

  useEffect(() => {
    if (disabled) {
      setOpened(false);
      setDraft(null);
      setActiveValue(null);
    }
  }, [disabled]);

  useEffect(() => {
    if (open) activeNode.current?.scrollIntoView({block: "nearest"});
  }, [open, activeOption]);

  function close() {
    setOpened(false);
    setDraft(null);
    setActiveValue(null);
  }

  function choose(option: ComboboxOption) {
    if (option.disabled || disabled) return;
    close();
    if (option.value !== value) onChange(option.value);
  }

  function keyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const direction = event.key === "ArrowDown" ? 1 : -1;
      if (!open) {
        setOpened(true);
        const first = options.find(option => option.value === value && !option.disabled);
        setActiveValue(first?.value ?? enabled[direction === 1 ? 0 : enabled.length - 1]?.value ?? null);
      } else {
        const index = enabled.findIndex(option => option.value === activeValue);
        const next = index < 0 ? (direction === 1 ? 0 : enabled.length - 1)
          : Math.min(enabled.length - 1, Math.max(0, index + direction));
        setActiveValue(enabled[next]?.value ?? null);
      }
    } else if (open && event.key === "Enter") {
      event.preventDefault();
      if (activeOption) choose(activeOption);
    } else if (open && event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      close();
    }
  }

  return (
    <div className={["di-combobox", className].filter(Boolean).join(" ")}>
      <div className="di-combobox-controls">
        <input ref={input} id={id ?? scope} role="combobox" type="text" autoComplete="off"
          aria-label={label} aria-describedby={describedBy} aria-invalid={invalid} aria-expanded={open}
          aria-autocomplete="list" aria-controls={open ? listId : undefined}
          aria-activedescendant={open && activeIndex >= 0 ? listId + "-" + activeIndex : undefined}
          value={open && draft !== null ? draft : selected?.label ?? ""} disabled={disabled}
          placeholder={placeholder} onClick={() => setOpened(true)}
          onBlur={close} onKeyDown={keyDown}
          onChange={event => {
            const query = event.currentTarget.value;
            setDraft(query);
            setOpened(true);
            setActiveValue(filterComboboxOptions(options, query).find(option => !option.disabled)?.value ?? null);
          }} />
        <button className="di-combobox-toggle" type="button" tabIndex={-1} disabled={disabled}
          aria-label={open ? "Hide options" : "Show options"}
          onMouseDown={event => event.preventDefault()} onClick={() => {
            if (open) close();
            else {
              input.current?.focus();
              setOpened(true);
            }
          }}><span aria-hidden="true">&#9662;</span></button>
      </div>
      {open && (
        <div className="di-combobox-popup">
          <ul id={listId} className="di-combobox-options" role="listbox" aria-label={label}>
            {visible.map((option, index) => (
              <li key={option.value} id={listId + "-" + index} role="option"
                aria-selected={option.value === value} aria-disabled={option.disabled || undefined}
                ref={index === activeIndex ? activeNode : null}
                data-active={index === activeIndex || undefined}
                onMouseDown={event => event.preventDefault()} onClick={() => choose(option)}>{option.label}</li>
            ))}
          </ul>
          {!visible.length && <div className="di-combobox-empty" role="status">No matching options</div>}
        </div>
      )}
    </div>
  );
}
