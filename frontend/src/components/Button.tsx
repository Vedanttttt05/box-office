import type { ComponentProps } from "react";

type Variant = "primary" | "secondary" | "quiet" | "danger";
type Size = "md" | "lg";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-ink text-paper hover:bg-ink/88 disabled:bg-ink/45",
  secondary:
    "border border-edge bg-paper text-ink hover:border-ink hover:bg-mist disabled:border-rule disabled:text-ink-soft",
  quiet: "text-ink hover:bg-mist disabled:text-ink-soft",
  danger: "bg-signal text-paper hover:bg-signal/88 disabled:bg-signal/45",
};

const SIZES: Record<Size, string> = {
  md: "h-10 px-4 text-base",
  lg: "h-12 px-6 text-base",
};

export interface ButtonProps extends ComponentProps<"button"> {
  variant?: Variant;
  size?: Size;
}

/** A button in one of the app's few styles. Defaults to type="button", so it never submits a form by accident. */
export function Button({ variant = "primary", size = "md", type = "button", className = "", ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-control font-semibold whitespace-nowrap transition-[background-color,border-color,color,translate] duration-150 active:translate-y-px disabled:cursor-not-allowed disabled:active:translate-y-0 ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
      {...props}
    />
  );
}
