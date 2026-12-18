import {useId, type ReactNode} from "react";
import {ColorPicker, type ColorPickerProps} from "./ColorPicker.js";
import {Combobox, type ComboboxOption} from "./Combobox.js";
import {CollapsiblePanel, type CollapsiblePanelProps} from "./CollapsiblePanel.js";
import {NumberDial, NumberInput, NumberScrub, NumberSlider} from "./NumberControls.js";

type FieldBase = {label: string; description?: string; disabled?: boolean};
type KeysOf<T, V> = {[K in keyof T]-?: T[K] extends V ? K : never}[keyof T] & string;

export type SchemaField<T extends object> = FieldBase & (
  | {type: "text"; name: KeysOf<T, string>; control?: "input" | "textarea"}
  | ({type: "text"; name: KeysOf<T, string>; control: "color"} & Pick<ColorPickerProps,
      "layout" | "formats" | "defaultFormat" | "presets" | "savedColors" | "onSavedColorsChange">)
  | {type: "text"; name: KeysOf<T, string>; control: "combobox"; options: readonly ComboboxOption[];
      placeholder?: string}
  | {type: "checkbox"; name: KeysOf<T, boolean>}
  | ({type: "number"; name: KeysOf<T, number>; step?: number} & (
      | {control?: "input" | "scrub"; min?: number; max?: number}
      | {control: "slider" | "dial"; min: number; max: number}
    ))
  | {type: "custom"; name: keyof T & string; render: (context: CustomFieldContext<T>) => ReactNode}
);

export interface CustomFieldContext<T extends object> {
  id: string;
  labelledBy: string;
  describedBy?: string;
  invalid?: boolean;
  disabled: boolean;
  values: Readonly<T>;
  setValue: <K extends keyof T>(name: K, value: T[K]) => void;
}

type SectionDisclosure = Pick<CollapsiblePanelProps, "defaultOpen" | "open" | "onOpenChange" | "theme">;

export type SchemaSection<T extends object> = {
  id: string;
  fields: readonly SchemaField<T>[];
} & (
  | {label?: string; disclosure?: never}
  | {label: string; disclosure: SectionDisclosure}
);

export interface SchemaFormProps<T extends object> {
  label: string;
  sections: readonly SchemaSection<T>[];
  values: Readonly<T>;
  onChange: (values: T) => void;
  disabled?: boolean;
  className?: string;
  /** Host validation messages, keyed by schema field name. */
  errors?: Readonly<Partial<Record<keyof T & string, string>>>;
  /** Show field errors inline but omit the summary when false. */
  showErrorSummary?: boolean;
}

/** Controlled fields that can be embedded in a form, settings page, or inspector. */
export function SchemaForm<T extends object>({
  label, sections, values, onChange, disabled = false, className, errors, showErrorSummary = true,
}: SchemaFormProps<T>) {
  const rootId = useId();
  const fieldId = (sectionId: string, name: string) =>
    rootId + "-" + encodeURIComponent(sectionId) + "-" + encodeURIComponent(name);
  const errorFor = (name: keyof T & string) => errors && Object.hasOwn(errors, name) ? errors[name]?.trim() : undefined;
  const entries = showErrorSummary && errors ? sections.flatMap(section => section.fields.flatMap(field => {
    const error = errorFor(field.name);
    return error ? [{id: fieldId(section.id, field.name), label: field.label, error, inactive: disabled || Boolean(field.disabled)}] : [];
  })) : [];

  function jump(id: string, source: HTMLElement) {
    const doc = source.ownerDocument;
    const row = doc.getElementById(id + "-row");
    if (!row) return;
    const focusField = () => {
      const primary = doc.getElementById(id);
      const candidates = [primary, ...row.querySelectorAll<HTMLElement>(
        'input:not([type="hidden"]),select,textarea,button,a[href],[tabindex]:not([tabindex="-1"])'
      )];
      for (const target of candidates) {
        if (!target || !row.contains(target) || target.matches(":disabled,[aria-disabled=true]")) continue;
        target.focus();
        if (doc.activeElement === target) return;
      }
      row.focus();
    };
    const body = row.closest<HTMLElement>(".di-panel-body[hidden]");
    if (!body) { focusField(); return; }
    const toggle = body.parentElement?.querySelector<HTMLButtonElement>(".di-panel-toggle");
    const focused = doc.activeElement;
    toggle?.click();
    doc.defaultView?.setTimeout(() => {
      if (!row.isConnected || doc.activeElement !== focused) return;
      if (body.hidden) toggle?.focus(); else focusField();
    }, 0);
  }
  function setValue<K extends keyof T>(name: K, value: T[K]) {
    if (!disabled) onChange({...values, [name]: value});
  }

  function renderField(field: SchemaField<T>, sectionId: string) {
    const id = fieldId(sectionId, field.name);
    const labelledBy = id + "-label";
    const error = errorFor(field.name);
    const hintId = field.description ? id + "-hint" : undefined;
    const errorId = error ? id + "-error" : undefined;
    const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;
    const inactive = disabled || Boolean(field.disabled);
    const props = {id, disabled: inactive, "aria-describedby": describedBy, "aria-invalid": error ? true : undefined};
    function update(value: string | boolean | number) {
      if (!inactive) setValue(field.name, value as T[typeof field.name]);
    }
    let control: ReactNode;
    if (field.type === "custom") {
      control = (
        <div role="group" aria-labelledby={labelledBy} aria-describedby={describedBy}>
          {field.render({id, labelledBy, describedBy, invalid: error ? true : undefined, values, disabled: inactive, setValue: (name, value) => {
            if (!inactive) setValue(name, value);
          }})}
        </div>
      );
    } else if (field.type === "checkbox") {
      control = <input {...props} type="checkbox" checked={values[field.name] === true}
        onChange={event => update(event.currentTarget.checked)} />;
    } else if (field.type === "text") {
      const value = String(values[field.name] ?? "");
      control = field.control === "combobox"
        ? <Combobox {...props} label={field.label} value={value} options={field.options}
            placeholder={field.placeholder} onChange={update} />
        : field.control === "color"
        ? <ColorPicker {...props} label={field.label} value={value} onChange={update} formats={field.formats}
            layout={field.layout} defaultFormat={field.defaultFormat} presets={field.presets} savedColors={field.savedColors}
            onSavedColorsChange={field.onSavedColorsChange} />
        : field.control === "textarea"
        ? <textarea {...props} value={value} onChange={event => update(event.currentTarget.value)} />
        : <input {...props} type="text" value={value} onChange={event => update(event.currentTarget.value)} />;
    } else {
      const value = Number(values[field.name]);
      const numberProps = {...props, value, min: field.min, max: field.max, step: field.step};
      if (field.control === "slider") {
        control = <NumberSlider {...numberProps} min={field.min} max={field.max} onChange={update} />;
      } else if (field.control === "dial") {
        control = <NumberDial {...numberProps} min={field.min} max={field.max} onChange={update} />;
      } else if (field.control === "scrub") {
        control = <NumberScrub {...numberProps} onChange={update} />;
      } else {
        control = <NumberInput {...numberProps} onChange={update} />;
      }
    }
    return (
      <div className="di-schema-field" key={field.name} id={error ? id + "-row" : undefined} tabIndex={error ? -1 : undefined}>
        {field.type === "custom" ? <span id={labelledBy}>{field.label}</span>
          : <label id={labelledBy} htmlFor={id}>{field.label}</label>}
        <div className="di-schema-control">
          {control}
          {field.description && <small id={hintId}>{field.description}</small>}
          {error && <small id={errorId} className="di-schema-error"><strong>Error:</strong> {error}</small>}
        </div>
      </div>
    );
  }
  return (
    <div className={["di-schema-form", className].filter(Boolean).join(" ")} role="group" aria-label={label}>
      {entries.length > 0 && <section className="di-schema-error-summary" aria-labelledby={rootId + "-errors"}>
        <h3 id={rootId + "-errors"}>{entries.length === 1 ? "Correct 1 error" : "Correct " + entries.length + " errors"}</h3>
        <ul>{entries.map(({id, label: fieldLabel, error, inactive}) => <li key={id}>
          {inactive ? <span>{fieldLabel}: {error}</span> : <a href={"#" + encodeURIComponent(id + "-row")}
            onClick={event => {
              if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
              event.preventDefault();
              jump(id, event.currentTarget);
            }}>{fieldLabel}: {error}</a>}
        </li>)}</ul>
      </section>}
      {sections.map(section => {
        const fields = section.fields.map(field => renderField(field, section.id));
        return section.disclosure ? (
          <CollapsiblePanel key={section.id} title={section.label} {...section.disclosure}>
            <fieldset className="di-schema-section di-schema-section-inner" disabled={disabled} aria-label={section.label}>
              {fields}
            </fieldset>
          </CollapsiblePanel>
        ) : (
          <fieldset key={section.id} className="di-schema-section" disabled={disabled}>
            {section.label && <legend>{section.label}</legend>}
            {fields}
          </fieldset>
        );
      })}
    </div>
  );
}
