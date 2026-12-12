export type ButtonVariant = "primary" | "secondary" | "quiet" | "danger";
export type ButtonSize = "md" | "lg";

const VARIANTS: Record<ButtonVariant, string> = {
  primary: "bg-ink text-paper hover:bg-ink/88 disabled:bg-ink/45",
  secondary:
    "border border-edge bg-paper text-ink hover:border-ink hover:bg-mist disabled:border-rule disabled:text-ink-soft",
  quiet: "text-ink hover:bg-mist disabled:text-ink-soft",
  danger: "bg-signal text-paper hover:bg-signal/88 disabled:bg-signal/45",
};

const SIZES: Record<ButtonSize, string> = {
  md: "h-10 px-4 text-base",
  lg: "h-12 px-6 text-base",
};

/** The classes of a button in one of the app's few styles, for buttons and links that act as buttons alike. */
export function buttonClasses(variant: ButtonVariant = "primary", size: ButtonSize = "md"): string {
  return `inline-flex shrink-0 items-center justify-center gap-2 rounded-control font-semibold whitespace-nowrap transition-[background-color,border-color,color,translate] duration-150 active:translate-y-px disabled:cursor-not-allowed disabled:active:translate-y-0 ${VARIANTS[variant]} ${SIZES[size]}`;
}
