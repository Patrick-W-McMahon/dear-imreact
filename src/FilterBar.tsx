import {useId} from "react";
import {Combobox, type ComboboxOption} from "./Combobox.js";

export interface FilterBarFacet {
  /** Unique ID in this bar. The host uses it as the key in values. */
  id: string;
  label: string;
  options: readonly ComboboxOption[];
  allLabel?: string;
  /** Set for long lists. Otherwise a native keyboard- and touch-friendly select is used. */
  searchable?: boolean;
  disabled?: boolean;
}

export type FilterBarValues = Readonly<Record<string, string | null | undefined>>;

export interface FilterBarProps {
  label: string;
  facets: readonly FilterBarFacet[];
  values: FilterBarValues;
  onChange: (facetId: string, value: string | null) => void;
  onClear: () => void;
  matchingCount: number;
  totalCount: number;
  clearLabel?: string;
  formatCount?: (matchingCount: number, totalCount: number) => string;
  disabled?: boolean;
  className?: string;
}

const all = "all";
const optionKey = (value: string) => "option:" + value;
const defaultCount = (matching: number, total: number) => `Showing ${matching} of ${total} results`;

/** A controlled row of related filters. The host computes available options, result counts, and resets. */
export function FilterBar({
  label, facets, values, onChange, onClear, matchingCount, totalCount, clearLabel = "Clear filters",
  formatCount = defaultCount, disabled = false, className,
}: FilterBarProps) {
  const scope = useId();
  const read = (id: string) => Object.hasOwn(values, id) ? values[id] : undefined;
  const hasSelection = facets.some(facet => read(facet.id) != null);
  return (
    <div role="group" aria-label={label} className={["di-filter-bar", className].filter(Boolean).join(" ")}>
      <div className="di-filter-bar-fields">
        {facets.map((facet, index) => {
          const id = scope + "-" + index;
          const options = [{value: all, label: facet.allLabel ?? "All"}, ...facet.options.map(option => ({
            ...option, value: optionKey(option.value),
          }))];
          const current = read(facet.id);
          const selected = current != null && facet.options.some(option => option.value === current)
            ? optionKey(current) : all;
          const unavailable = disabled || facet.disabled;
          const change = (key: string) => {
            if (unavailable || key === selected) return;
            if (key === all) onChange(facet.id, null);
            else {
              const option = facet.options.find(item => optionKey(item.value) === key && !item.disabled);
              if (option) onChange(facet.id, option.value);
            }
          };
          return (
            <div key={facet.id} className="di-filter-bar-field">
              <label htmlFor={id}>{facet.label}</label>
              {facet.searchable ? (
                <Combobox id={id} label={facet.label} options={options} value={selected}
                  disabled={unavailable} onChange={change}/>
              ) : (
                <select id={id} value={selected} disabled={unavailable}
                  onChange={event => change(event.currentTarget.value)}>
                  {options.map(option => <option key={option.value} value={option.value}
                    disabled={"disabled" in option ? option.disabled : undefined}>{option.label}</option>)}
                </select>
              )}
            </div>
          );
        })}
        <button type="button" disabled={disabled || !hasSelection} onClick={onClear}>{clearLabel}</button>
      </div>
      <p role="status" aria-live="polite" aria-atomic="true" className="di-filter-bar-count">{formatCount(matchingCount, totalCount)}</p>
    </div>
  );
}
