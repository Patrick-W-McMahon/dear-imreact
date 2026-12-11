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
  className, selectedId, onSelectionChange, onAdd, onRemove,
  addLabel = "Add item", removeLabel = "Remove selected item",
}: EditableListProps<T>): React.ReactElement {
  const titleId = useId();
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

  return (
    <div className={["di-editable-list", className].filter(Boolean).join(" ")} role="group" aria-labelledby={titleId}>
      <div className="di-editable-list__header" id={titleId}>{label}</div>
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
      {(onAdd || onRemove) && (
        <div className="di-editable-list__actions">
          {onAdd && <button className="di-editable-list__action" type="button" aria-label={addLabel}
            title={addLabel} onClick={onAdd}><span aria-hidden="true">+</span></button>}
          {onRemove && <button className="di-editable-list__action" type="button" aria-label={removeLabel}
            title={removeLabel} disabled={!activeRow} onClick={remove}><span aria-hidden="true">&#8722;</span></button>}
        </div>
      )}
    </div>
  );
}
