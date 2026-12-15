import {useId, useRef, useState, type FormEvent} from "react";
import {Modal} from "./Modal.js";

export interface FilePickerEntry {
  id: string;
  name: string;
  kind: "file" | "folder";
  disabled?: boolean;
}
export interface FilePickerFilter {
  id: string;
  label: string;
  /** Filename suffixes including the dot, matched case-insensitively. */
  extensions: readonly string[];
}
export type FilePickerChoice =
  | {mode: "open"; folderId: string; entry: FilePickerEntry}
  | {mode: "save"; folderId: string; name: string};
export interface FilePickerProps {
  open: boolean;
  mode: "open" | "save";
  /** Breadcrumbs and entries are supplied by the application, not read from disk. */
  folder: {id: string; name: string};
  ancestors?: readonly {id: string; name: string}[];
  entries: readonly FilePickerEntry[];
  filters?: readonly FilePickerFilter[];
  initialName?: string;
  loading?: boolean;
  error?: string;
  onRetry?: () => void;
  validateName?: (name: string) => string | undefined;
  onNavigate: (folderId: string) => void;
  onChoose: (choice: FilePickerChoice) => void;
  onCancel: () => void;
}

export function filePickerMatches(name: string, filter?: FilePickerFilter): boolean {
  return !filter || filter.extensions.length === 0 ||
    filter.extensions.some(extension => name.toLowerCase().endsWith(extension.toLowerCase()));
}

export function filePickerNameError(name: string, validate?: FilePickerProps["validateName"]): string | undefined {
  if (!name.trim()) return "Enter a filename.";
  if (name === "." || name === ".." || /[\/\\\x00-\x1f\x7f]/.test(name)) return "Enter a filename, not a path.";
  return validate?.(name) || undefined;
}

/** A picker for host-authorized entries. Choosing never opens, writes, or overwrites a file itself. */
export function FilePicker(props: FilePickerProps) {
  return <PickerDialog {...props} key={String(props.open) + ":" + props.mode}/>;
}

function PickerDialog({
  open, mode, folder, ancestors = [], entries, filters = [], initialName = "", loading, error,
  onRetry, validateName, onNavigate, onChoose, onCancel,
}: FilePickerProps) {
  const initialFocus = useRef<HTMLHeadingElement>(null);
  const formId = useId(), feedbackId = useId();
  const [filterId, setFilter] = useState("");
  const [selection, setSelection] = useState<{folderId: string; entryId: string}>();
  const [name, setName] = useState(initialName);
  const [attempted, setAttempted] = useState(false);
  const filter = filters.find(rule => rule.id === filterId);
  const visible = entries.filter(entry => entry.kind === "folder" || filePickerMatches(entry.name, filter));
  const selected = selection?.folderId === folder.id
    ? visible.find(entry => entry.id === selection.entryId && entry.kind === "file" && !entry.disabled)
    : undefined;
  const invalid = attempted && mode === "save" ? filePickerNameError(name, validateName) : undefined;
  function submit(event: FormEvent) {
    event.preventDefault();
    if (loading || error) return;
    if (mode === "open") {
      if (selected) onChoose({mode, folderId: folder.id, entry: selected});
    } else {
      setAttempted(true);
      if (!filePickerNameError(name, validateName)) onChoose({mode, folderId: folder.id, name});
    }
  }
  return <Modal open={open} title={mode === "save" ? "Save As" : "Open file"}
    initialFocusRef={initialFocus} onOpenChange={onCancel}
    footer={<><button type="button" onClick={onCancel}>Cancel</button>
      <button type="submit" form={formId} disabled={!!loading || !!error || mode === "open" && !selected}>
        {mode === "save" ? "Save" : "Open"}
      </button></>}>
    <form id={formId} className="di-file-picker" onSubmit={submit}>
      <nav aria-label="Folder path">{ancestors.map(ancestor =>
        <button key={ancestor.id} type="button" onClick={() => {setSelection(undefined); onNavigate(ancestor.id);}}>
          {ancestor.name}
        </button>
      )}</nav>
      <h3 ref={initialFocus} tabIndex={-1}>{folder.name}</h3>
      {filters.length > 0 && <label>File type <select value={filter?.id ?? ""} onChange={event => {
        setSelection(undefined); setFilter(event.currentTarget.value);
      }}>
        <option value="">All files</option>
        {filters.map(rule => <option key={rule.id} value={rule.id}>{rule.label}</option>)}
      </select></label>}
      <div aria-busy={!!loading}>
        {loading ? <p role="status">Loading files…</p> : error ? <>
          <p role="alert">{error}</p>{onRetry && <button type="button" onClick={onRetry}>Retry</button>}
        </> : !visible.length ? <p role="status">No matching files or folders.</p> :
          <ul aria-label="Files and folders">{visible.map(entry => <li key={entry.id}>
            <button type="button" disabled={entry.disabled}
              aria-pressed={entry.kind === "file" && mode === "open" ? selected?.id === entry.id : undefined}
              onClick={() => {
                if (entry.kind === "folder") {
                  setSelection(undefined); onNavigate(entry.id);
                } else if (mode === "save") {
                  setName(entry.name); setAttempted(false);
                } else {
                  setSelection({folderId: folder.id, entryId: entry.id});
                }
              }}
              onDoubleClick={mode === "open" && entry.kind === "file" && !entry.disabled
                ? () => onChoose({mode, folderId: folder.id, entry}) : undefined}>
              {entry.kind === "folder" && <span aria-hidden="true">▸ </span>}{entry.name}
              {entry.kind === "folder" && <span className="di-file-picker-type"> Folder</span>}
            </button>
          </li>)}</ul>}
      </div>
      {mode === "save" && <label>Filename <input value={name} required
        aria-invalid={!!invalid} aria-describedby={invalid ? feedbackId : undefined}
        onChange={event => {setName(event.currentTarget.value); setAttempted(false);}}/></label>}
      {invalid && <p id={feedbackId} role="alert">{invalid}</p>}
    </form>
  </Modal>;
}
