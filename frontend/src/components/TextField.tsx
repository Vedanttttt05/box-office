import { useId, type ComponentProps, type ReactNode } from "react";

export interface TextFieldProps extends Omit<ComponentProps<"input">, "id"> {
  label: string;
  /** Shown under the field, which is then marked invalid. */
  error?: string;
  /** Guidance shown under the field while there is no error. */
  hint?: string;
  /** Placed inside the field's left edge, e.g. a currency symbol. */
  leading?: ReactNode;
  /** Placed inside the field's right edge, e.g. a show-password toggle. */
  trailing?: ReactNode;
}

/** A labelled input whose error or hint is announced as its description. */
export function TextField({ label, error, hint, leading, trailing, className = "", ...input }: TextFieldProps) {
  const id = useId();
  const descriptionId = `${id}-description`;
  const description = error ?? hint;

  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <div className="relative">
        {leading && (
          <div className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-ink-soft">
            {leading}
          </div>
        )}
        <input
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={description ? descriptionId : undefined}
          className={`h-11 w-full rounded-control border border-edge bg-paper px-3.5 text-base text-ink transition-colors placeholder:text-ink-soft hover:border-ink-soft focus-visible:border-ink focus-visible:outline-offset-1 aria-invalid:border-signal ${leading ? "pl-8" : ""} ${trailing ? "pr-18" : ""}`}
          {...input}
        />
        {trailing && <div className="absolute inset-y-0 right-1.5 flex items-center">{trailing}</div>}
      </div>
      {description && (
        <p id={descriptionId} className={`text-sm ${error ? "text-signal" : "text-ink-soft"}`}>
          {description}
        </p>
      )}
    </div>
  );
}
