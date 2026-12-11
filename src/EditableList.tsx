import React, {useId, useState} from "react";

export interface EditableListProps<T> {
  /** Records rendered by the list. The caller owns and updates this array. */
  items: readonly T[];
  /** A stable, unique identifier for each record. */
  getItemId: (item: T) => string;
  /** The item button's content. Do not place interactive controls inside it. */
  renderItem: (item: T) => React.ReactNode;
  /** Optional visible title, also used as the list's accessible name. */
  label?: string;
  emptyText?: React.ReactNode;
  className?: string;
  /** Use a narrow, attached button tray instead of the full-width footer. */
  variant?: "default" | "tabbed" | "header";
  /** Shape where the tabbed action tray meets the list. */
  trayJoin?: "square" | "curved";
  collapsible?: boolean;
  /** Applies when collapsing is enabled and open is not controlled. */
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open:boolean)=>void;
  /** When supplied, controls selection; null means no item is selected. */
  selectedId?: string | null;
  onSelectionChange?: (id: string | null) => void;
  /** Invoked by the plus button. Update items to display the new record. */
  onAdd?: () => void;
  /** Invoked by the minus button for the selected record. Update items to remove it. */
  onRemove?: (item: T) => void;
  /** Accessible names for the icon-only actions. */
  addLabel?: string;
  removeLabel?: string;
}

export function EditableList<T>({
  items, getItemId, renderItem, label = "Items", emptyText = "No items yet.",
  className, variant = "default", trayJoin = "square", collapsible = false, defaultOpen = true, open, onOpenChange,
  selectedId, onSelectionChange, onAdd, onRemove,
  addLabel = "Add item", removeLabel = "Remove selected item",
}: EditableListProps<T>): React.ReactElement {
  const titleId = useId();
  const bodyId = titleId + "-body";
  const [localOpen,setLocalOpen] = useState(defaultOpen);
  const expanded = !collapsible || (open ?? localOpen);
  function toggle(){
    if(open === undefined) setLocalOpen(!expanded);
    onOpenChange?.(!expanded);
  }
  const [localId, setLocalId] = useState<string | null>(null);
  const controlled = selectedId !== undefined;
  const activeId = controlled ? selectedId : localId;
  const rows = items.map(item => ({item, id: getItemId(item)}));
  const activeRow = rows.find(row => row.id === activeId);

  function select(id: string | null) {
    if (!controlled) setLocalId(id);
    onSelectionChange?.(id);
  }

  function remove() {
    if (!activeRow || !onRemove) return;
    onRemove(activeRow.item);
    select(null);
  }

  const actions = (onAdd || onRemove) && (
        <div className="di-editable-list__actions" data-tray-join={variant === "tabbed" ? trayJoin : undefined}>
          {variant === "tabbed" && trayJoin === "curved" && (["start","end"] as const).map(side => (
            <svg key={side} aria-hidden="true" focusable="false" className="di-editable-list__join"
              data-side={side} viewBox="0 0 10 10">
              <path d="M0 .5 C5 .5 8.5 3.8 8.5 9 H10 V0 H0 Z" className="di-editable-list__join-fill"/>
              <path d="M0 .5 C5 .5 8.5 3.8 8.5 9" className="di-editable-list__join-line"/>
            </svg>
          ))}
          {onAdd && <button className="di-editable-list__action" type="button" aria-label={addLabel}
            title={addLabel} onClick={onAdd}><span aria-hidden="true">+</span>{variant === "header" && <span>Add</span>}</button>}
          {onRemove && <button className="di-editable-list__action" type="button" aria-label={removeLabel}
            title={removeLabel} disabled={!activeRow} onClick={remove}><span aria-hidden="true">&#8722;</span>{variant === "header" && <span>Remove</span>}</button>}
        </div>
      );

  return (
    <div className={["di-editable-list", className].filter(Boolean).join(" ")} role="group" data-variant={variant} aria-labelledby={titleId}>
      <div className="di-editable-list__header">
        {collapsible ? <button className="di-editable-list__toggle" type="button" id={titleId}
          aria-expanded={expanded} aria-controls={bodyId} onClick={toggle}>
          <span className="di-editable-list__chevron" aria-hidden="true">&#8250;</span>{label}
        </button> : <span id={titleId}>{label}</span>}
        {variant === "header" && expanded && actions}
      </div>
      <div id={bodyId} hidden={!expanded}>
      {rows.length ? (
        <ul className="di-editable-list__items" aria-labelledby={titleId}>
          {rows.map(({item, id}) => (
            <li key={id}>
              <button className="di-editable-list__item" type="button" aria-pressed={id === activeId}
                onClick={() => select(id === activeId ? null : id)}>{renderItem(item)}</button>
            </li>
          ))}
        </ul>
      ) : <div className="di-editable-list__empty" role="status">{emptyText}</div>}
      </div>
      {variant !== "header" && expanded && actions}
    </div>
  );
}
