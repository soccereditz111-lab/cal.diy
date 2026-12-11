"use client";

import { useState } from "react";
import type { FormField, FieldType, FormFieldOption } from "../types";
import { slugifyIdentifier, ensureUniqueIdentifier } from "../lib/identifier";

const FIELD_TYPES: { value: FieldType; label: string }[] = [
  { value: "text", label: "Short Text" },
  { value: "textarea", label: "Long Text" },
  { value: "email", label: "Email" },
  { value: "phone", label: "Phone" },
  { value: "number", label: "Number" },
  { value: "select", label: "Dropdown" },
  { value: "radio", label: "Radio" },
  { value: "checkbox", label: "Checkboxes" },
  { value: "multiselect", label: "Multi-select" },
  { value: "name", label: "Name" },
];

interface FormFieldEditorProps {
  field: FormField;
  allIdentifiers: string[];
  onChange: (field: FormField) => void;
  onRemove: () => void;
}

export function FormFieldEditor({
  field,
  allIdentifiers,
  onChange,
  onRemove,
}: FormFieldEditorProps) {
  const [local, setLocal] = useState(field);

  const update = (patch: Partial<FormField>) => {
    const next = { ...local, ...patch };
    setLocal(next);
    onChange(next);
  };

  const handleLabelChange = (label: string) => {
    const base = slugifyIdentifier(label);
    const others = allIdentifiers.filter((id) => id !== local.identifier);
    const identifier = ensureUniqueIdentifier(base, others);
    update({ label, identifier });
  };

  const needsOptions =
    local.type === "select" ||
    local.type === "radio" ||
    local.type === "checkbox" ||
    local.type === "multiselect";

  return (
    <div className="rounded-cal-lg border border-default bg-default p-4 shadow-elevation-low">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="flex-1 space-y-3">
          <div>
            <label className="mb-1 block text-sm font-medium text-emphasis">
              Label
            </label>
            <input
              className="w-full rounded-cal border border-default bg-default px-3 py-2 text-sm text-default outline-none focus:border-emphasis focus:ring-1 focus:ring-emphasis"
              value={local.label}
              onChange={(e) => handleLabelChange(e.target.value)}
              placeholder="Question label"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-sm font-medium text-emphasis">
                Identifier
              </label>
              <input
                className="w-full rounded-cal border border-default bg-muted px-3 py-2 text-sm text-subtle outline-none"
                value={local.identifier}
                onChange={(e) =>
                  update({
                    identifier: slugifyIdentifier(e.target.value),
                  })
                }
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-emphasis">
                Type
              </label>
              <select
                className="w-full rounded-cal border border-default bg-default px-3 py-2 text-sm text-default outline-none focus:border-emphasis"
                value={local.type}
                onChange={(e) =>
                  update({ type: e.target.value as FieldType })
                }
              >
                {FIELD_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 text-sm text-default">
              <input
                type="checkbox"
                checked={local.required}
                onChange={(e) => update({ required: e.target.checked })}
                className="rounded-cal border-default"
              />
              Required
            </label>
          </div>

          {needsOptions && (
            <OptionsEditor
              options={local.options ?? []}
              onChange={(options) => update({ options })}
            />
          )}
        </div>

        <button
          type="button"
          onClick={onRemove}
          className="rounded-cal px-2 py-1 text-sm text-error hover:bg-error"
        >
          Remove
        </button>
      </div>
    </div>
  );
}

function OptionsEditor({
  options,
  onChange,
}: {
  options: FormFieldOption[];
  onChange: (opts: FormFieldOption[]) => void;
}) {
  const add = () => {
    onChange([
      ...options,
      { id: crypto.randomUUID(), label: `Option ${options.length + 1}` },
    ]);
  };

  const updateLabel = (id: string, label: string) => {
    onChange(options.map((o) => (o.id === id ? { ...o, label } : o)));
  };

  const remove = (id: string) => {
    onChange(options.filter((o) => o.id !== id));
  };

  return (
    <div className="space-y-2">
      <div className="text-sm font-medium text-emphasis">Options</div>
      {options.map((opt) => (
        <div key={opt.id} className="flex items-center gap-2">
          <input
            className="flex-1 rounded-cal border border-default bg-default px-3 py-1.5 text-sm text-default outline-none focus:border-emphasis"
            value={opt.label}
            onChange={(e) => updateLabel(opt.id, e.target.value)}
          />
          <button
            type="button"
            onClick={() => remove(opt.id)}
            className="text-sm text-subtle hover:text-error"
          >
            ×
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={add}
        className="text-sm font-medium text-brand hover:underline"
      >
        + Add option
      </button>
    </div>
  );
}
