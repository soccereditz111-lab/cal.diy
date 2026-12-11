"use client";

import { useState } from "react";
import type { FormField, RoutingForm } from "../types";
import { sanitizeResponse } from "../secure-route-evaluator";

interface PublicFormProps {
  form: Pick<RoutingForm, "id" | "name" | "description" | "fields" | "settings">;
  onSubmit: (response: Record<string, unknown>) => Promise<void> | void;
  isSubmitting?: boolean;
}

export function PublicForm({ form, onSubmit, isSubmitting }: PublicFormProps) {
  const [values, setValues] = useState<Record<string, unknown>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  const setValue = (identifier: string, value: unknown) => {
    setValues((prev) => ({ ...prev, [identifier]: value }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next[identifier];
      return next;
    });
  };

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    for (const field of form.fields) {
      const val = values[field.identifier];
      if (field.required) {
        const empty =
          val === undefined ||
          val === null ||
          val === "" ||
          (Array.isArray(val) && val.length === 0);
        if (empty) next[field.identifier] = "This field is required";
      }
      if (field.type === "email" && val && typeof val === "string") {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
          next[field.identifier] = "Enter a valid email";
        }
      }
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    const clean = sanitizeResponse(values, form.fields);
    await onSubmit(clean);
  };

  return (
    <div className="mx-auto w-full max-w-lg">
      <div className="rounded-cal-xl border border-default bg-default p-6 shadow-elevation-low sm:p-8">
        <div className="mb-6">
          <h1 className="text-xl font-semibold text-emphasis">{form.name}</h1>
          {form.description && (
            <p className="mt-1 text-sm text-subtle">{form.description}</p>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {form.fields.map((field) => (
            <FieldInput
              key={field.id}
              field={field}
              value={values[field.identifier]}
              error={errors[field.identifier]}
              onChange={(v) => setValue(field.identifier, v)}
            />
          ))}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-cal bg-brand px-4 py-2.5 text-sm font-medium text-brand shadow-button-solid-brand-default transition hover:bg-brand-emphasis disabled:opacity-60"
          >
            {isSubmitting
              ? "Submitting…"
              : form.settings?.submitText ?? "Continue"}
          </button>
        </form>
      </div>
    </div>
  );
}

function FieldInput({
  field,
  value,
  error,
  onChange,
}: {
  field: FormField;
  value: unknown;
  error?: string;
  onChange: (v: unknown) => void;
}) {
  const baseInput =
    "w-full rounded-cal border border-default bg-default px-3 py-2 text-sm text-default outline-none focus:border-emphasis focus:ring-1 focus:ring-emphasis";

  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-emphasis">
        {field.label}
        {field.required && <span className="ml-0.5 text-error">*</span>}
      </label>

      {field.type === "textarea" ? (
        <textarea
          className={baseInput}
          rows={3}
          placeholder={field.placeholder}
          value={(value as string) ?? ""}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : field.type === "select" ? (
        <select
          className={baseInput}
          value={(value as string) ?? ""}
          onChange={(e) => onChange(e.target.value)}
        >
          <option value="">Select…</option>
          {(field.options ?? []).map((o) => (
            <option key={o.id} value={o.label}>
              {o.label}
            </option>
          ))}
        </select>
      ) : field.type === "radio" ? (
        <div className="space-y-2">
          {(field.options ?? []).map((o) => (
            <label key={o.id} className="flex items-center gap-2 text-sm">
              <input
                type="radio"
                name={field.identifier}
                checked={value === o.label}
                onChange={() => onChange(o.label)}
              />
              {o.label}
            </label>
          ))}
        </div>
      ) : field.type === "checkbox" || field.type === "multiselect" ? (
        <div className="space-y-2">
          {(field.options ?? []).map((o) => {
            const arr = Array.isArray(value) ? (value as string[]) : [];
            const checked = arr.includes(o.label);
            return (
              <label key={o.id} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => {
                    if (checked) onChange(arr.filter((x) => x !== o.label));
                    else onChange([...arr, o.label]);
                  }}
                />
                {o.label}
              </label>
            );
          })}
        </div>
      ) : (
        <input
          className={baseInput}
          type={
            field.type === "email"
              ? "email"
              : field.type === "number"
                ? "number"
                : field.type === "phone"
                  ? "tel"
                  : "text"
          }
          placeholder={field.placeholder}
          value={(value as string | number) ?? ""}
          onChange={(e) =>
            onChange(
              field.type === "number"
                ? e.target.valueAsNumber
                : e.target.value
            )
          }
        />
      )}

      {error && <p className="mt-1 text-xs text-error">{error}</p>}
    </div>
  );
}
