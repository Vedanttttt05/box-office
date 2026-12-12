import { useState, type ChangeEvent } from "react";
import type { z } from "zod";

/** One message per field that needs fixing, keyed by field name. */
export type FieldErrors<T> = Partial<Record<keyof T, string>>;

/** The first message for each invalid field of a failed zod parse. */
export function fieldErrorsOf<T>(error: z.ZodError<T>): FieldErrors<T> {
  const errors: FieldErrors<T> = {};
  for (const issue of error.issues) {
    const field = issue.path[0] as keyof T | undefined;
    if (field !== undefined && errors[field] === undefined) {
      errors[field] = issue.message;
    }
  }
  return errors;
}

/**
 * Values and errors of a form of text inputs. `field(name)` gives an input its
 * value, error and change handler; changing a field clears its error.
 */
export function useFormState<T extends Record<string, string>>(initial: T) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<FieldErrors<T>>({});

  const field = (name: keyof T) => ({
    value: values[name],
    error: errors[name],
    onChange: (event: ChangeEvent<HTMLInputElement>) => {
      const { value } = event.target;
      setValues((current) => ({ ...current, [name]: value }));
      setErrors((current) => ({ ...current, [name]: undefined }));
    },
  });

  return { values, errors, setErrors, field };
}
