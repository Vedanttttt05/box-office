import { useState, type ChangeEvent } from "react";
import type { z } from "zod";

/** One message per field that needs fixing, keyed by field name. */
export type FieldErrors<T> = Partial<Record<keyof T, string>>;

/** The first message for each invalid field of a failed zod parse. */
export function fieldErrorsOf(error: z.ZodError): Partial<Record<string, string>> {
  const errors: Partial<Record<string, string>> = {};
  for (const issue of error.issues) {
    const field = issue.path[0];
    if (typeof field === "string" && errors[field] === undefined) {
      errors[field] = issue.message;
    }
  }
  return errors;
}

/** Moves focus to the form's field called `name`; for a group of radios, to its first. */
export function focusField(form: HTMLFormElement, name: string): void {
  const field = form.elements.namedItem(name);
  const input = field instanceof RadioNodeList ? field[0] : field;
  if (input instanceof HTMLElement) {
    input.focus();
  }
}

/**
 * Values and errors of a form of text inputs. `field(name)` gives an input its
 * name, value, error and change handler; changing a field clears its error.
 */
export function useFormState<T extends Record<string, string>>(initial: T) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<FieldErrors<T>>({});

  const field = (name: keyof T & string) => ({
    name,
    value: values[name],
    error: errors[name],
    onChange: (event: ChangeEvent<HTMLInputElement>) => {
      const { value } = event.target;
      setValues((current) => ({ ...current, [name]: value }));
      setErrors((current) => ({ ...current, [name]: undefined }));
    },
  });

  /**
   * Checks the values against `schema`. On failure it shows each field's
   * message, moves focus to the first field to fix and returns null.
   */
  const validate = <S extends z.ZodType>(schema: S, form: HTMLFormElement): z.output<S> | null => {
    const parsed = schema.safeParse(values);
    if (parsed.success) {
      return parsed.data;
    }
    setErrors(fieldErrorsOf(parsed.error) as FieldErrors<T>);
    const firstField = parsed.error.issues[0]?.path[0];
    if (typeof firstField === "string") {
      focusField(form, firstField);
    }
    return null;
  };

  return { values, errors, setErrors, field, validate };
}

/** What useFormState returns, for components that render part of a form. */
export type FormState<T extends Record<string, string>> = ReturnType<typeof useFormState<T>>;
