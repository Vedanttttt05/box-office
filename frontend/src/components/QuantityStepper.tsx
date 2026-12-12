import { useState, type ReactNode } from "react";

interface QuantityStepperProps {
  id: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  /** Names of the step buttons, e.g. "Remove a ticket" and "Add a ticket". */
  decreaseLabel: string;
  increaseLabel: string;
  /** The id of a hint about the limits, read out with the field. */
  describedBy?: string;
}

/**
 * A whole number between `min` and `max`: step buttons either side of a box
 * that also takes typing. A typed number past a limit stops at it, and a box
 * left empty goes back to `min`.
 */
export function QuantityStepper({
  id,
  value,
  min,
  max,
  onChange,
  decreaseLabel,
  increaseLabel,
  describedBy,
}: QuantityStepperProps) {
  const [emptied, setEmptied] = useState(false);

  function type(text: string) {
    const digits = text.replace(/\D/g, "");
    setEmptied(digits === "");
    if (digits !== "") {
      onChange(Math.min(Math.max(Number(digits), min), max));
    }
  }

  function leave() {
    if (emptied) {
      setEmptied(false);
      onChange(min);
    }
  }

  return (
    <div className="inline-flex h-12 items-center rounded-full border border-edge bg-paper p-1 transition-colors has-[input:focus-visible]:border-ink has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-ink">
      <StepButton label={decreaseLabel} disabled={value <= min} onClick={() => onChange(value - 1)}>
        <path d="M5 10h10" />
      </StepButton>
      <input
        id={id}
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        step={1}
        value={emptied ? "" : value}
        onChange={(event) => type(event.target.value)}
        onBlur={leave}
        aria-describedby={describedBy}
        className="h-full w-14 bg-transparent text-center text-lg font-semibold tabular-nums [appearance:textfield] focus-visible:outline-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
      />
      <StepButton label={increaseLabel} disabled={value >= max} onClick={() => onChange(value + 1)}>
        <path d="M5 10h10M10 5v10" />
      </StepButton>
    </div>
  );
}

function StepButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="grid size-10 place-items-center rounded-full text-ink transition-[background-color,color,translate] hover:bg-mist active:translate-y-px disabled:cursor-not-allowed disabled:text-ink-soft/40 disabled:hover:bg-transparent disabled:active:translate-y-0"
    >
      <svg aria-hidden="true" viewBox="0 0 20 20" className="size-5 fill-none stroke-current" strokeWidth="2" strokeLinecap="round">
        {children}
      </svg>
    </button>
  );
}
