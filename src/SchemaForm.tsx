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
}

/** Controlled fields that can be embedded in a form, settings page, or inspector. */
export function SchemaForm<T extends object>({
  label, sections, values, onChange, disabled = false, className,
}: SchemaFormProps<T>) {
  const rootId = useId();
  function setValue<K extends keyof T>(name: K, value: T[K]) {
    if (!disabled) onChange({...values, [name]: value});
  }

  function renderField(field: SchemaField<T>, sectionId: string) {
    const id = rootId + "-" + encodeURIComponent(sectionId) + "-" + encodeURIComponent(field.name);
    const labelledBy = id + "-label";
    const describedBy = field.description ? id + "-hint" : undefined;
    const inactive = disabled || Boolean(field.disabled);
    const props = {id, disabled: inactive, "aria-describedby": describedBy};
    function update(value: string | boolean | number) {
      if (!inactive) setValue(field.name, value as T[typeof field.name]);
    }
    let control: ReactNode;
    if (field.type === "custom") {
      control = (
        <div role="group" aria-labelledby={labelledBy} aria-describedby={describedBy}>
          {field.render({id, labelledBy, describedBy, values, disabled: inactive, setValue: (name, value) => {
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
      <div className="di-schema-field" key={field.name}>
        {field.type === "custom" ? <span id={labelledBy}>{field.label}</span>
          : <label id={labelledBy} htmlFor={id}>{field.label}</label>}
        <div className="di-schema-control">
          {control}
          {field.description && <small id={describedBy}>{field.description}</small>}
        </div>
      </div>
    );
  }
  return (
    <div className={["di-schema-form", className].filter(Boolean).join(" ")} role="group" aria-label={label}>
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
