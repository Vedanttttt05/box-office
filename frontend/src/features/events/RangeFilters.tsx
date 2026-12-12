import { useEffect } from "react";
import { TextField } from "../../components/TextField";
import { useDraft } from "../../lib/useDraft";
import { datesOutOfOrder, datesSummary, dayIn, isPrice, priceSummary, pricesOutOfOrder } from "./filters";
import { FilterPopover } from "./FilterPopover";

/** How long typing a price must pause before it applies. */
const PRICE_DELAY_MS = 300;

/** What a price field accepts while it's typed: up to 99,999,999.99, the backend's limit. */
const PRICE_IN_PROGRESS = /^\d{0,8}(\.\d{0,2})?$/;

const calendarIcon = (
  <svg viewBox="0 0 20 20" className="size-4.5 fill-none stroke-current" strokeWidth="1.75" strokeLinecap="round">
    <rect x="3" y="4.5" width="14" height="12.5" rx="2" />
    <path d="M3 8.5h14M7 2.75v3.5M13 2.75v3.5" />
  </svg>
);

const rupeeIcon = (
  <svg
    viewBox="0 0 20 20"
    className="size-4.5 fill-none stroke-current"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M6 4h9M6 7.5h9M9.5 4c4.5 0 4.5 7-.5 7H6l7 6" />
  </svg>
);

interface Range {
  low?: string;
  high?: string;
}

const sameRange = (a: Range, b: Range) => a.low === b.low && a.high === b.high;
const rangeDraft = (range: Range) => ({ low: range.low ?? "", high: range.high ?? "" });

/** The draft of a two-ended filter, which may hold more than applies, such as an end that's out of order. */
function useRangeDraft(low: string | undefined, high: string | undefined) {
  const range: Range = { low, high };
  const { draft, setDraft, markApplied } = useDraft(range, rangeDraft, sameRange);
  return { draft, setDraft, markApplied, canClear: draft.low !== "" || draft.high !== "" };
}

interface DateFilterProps {
  from?: string;
  to?: string;
  onChange: (range: { from?: string; to?: string }) => void;
}

/** First and last day to include. An end before the start is explained and left out. */
export function DateFilter({ from, to, onChange }: DateFilterProps) {
  const { draft, setDraft, markApplied, canClear } = useRangeDraft(from, to);
  const outOfOrder = datesOutOfOrder(draft.low, draft.high);

  function update(next: { low: string; high: string }) {
    setDraft(next);
    const complete = (day: string) => day === "" || dayIn(day) !== null;
    if (!complete(next.low) || !complete(next.high)) {
      return;
    }
    const range = {
      from: next.low || undefined,
      to: next.high && !datesOutOfOrder(next.low, next.high) ? next.high : undefined,
    };
    markApplied({ low: range.from, high: range.to });
    onChange(range);
  }

  return (
    <FilterPopover
      label="Dates"
      summary={datesSummary(from, to)}
      icon={calendarIcon}
      canClear={canClear}
      onClear={() => update({ low: "", high: "" })}
    >
      <div className="grid grid-cols-2 gap-3">
        <TextField
          label="From"
          type="date"
          value={draft.low}
          onChange={(event) => update({ ...draft, low: event.target.value })}
        />
        <TextField
          label="To"
          type="date"
          value={draft.high}
          min={draft.low || undefined}
          onChange={(event) => update({ ...draft, high: event.target.value })}
          error={outOfOrder ? "Choose an end date on or after the start date." : undefined}
        />
      </div>
    </FilterPopover>
  );
}

interface PriceFilterProps {
  minPrice?: string;
  maxPrice?: string;
  onChange: (range: { minPrice?: string; maxPrice?: string }) => void;
}

/** Lowest and highest ticket price, applied once typing pauses. A highest below the lowest is explained and left out. */
export function PriceFilter({ minPrice, maxPrice, onChange }: PriceFilterProps) {
  const { draft, setDraft, markApplied, canClear } = useRangeDraft(minPrice, maxPrice);
  const outOfOrder = pricesOutOfOrder(draft.low, draft.high);
  // "500." is on its way to a price; wait for it rather than dropping the filter.
  const complete = (draft.low === "" || isPrice(draft.low)) && (draft.high === "" || isPrice(draft.high));

  useEffect(() => {
    const range = { minPrice: draft.low || undefined, maxPrice: outOfOrder ? undefined : draft.high || undefined };
    if (!complete || (range.minPrice === minPrice && range.maxPrice === maxPrice)) {
      return;
    }
    const timer = setTimeout(() => {
      markApplied({ low: range.minPrice, high: range.maxPrice });
      onChange(range);
    }, PRICE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [draft, outOfOrder, complete, minPrice, maxPrice, onChange, markApplied]);

  function edit(end: keyof typeof draft, typed: string) {
    const value = typed.replace(/[\s,₹]/g, "");
    if (PRICE_IN_PROGRESS.test(value)) {
      setDraft((current) => ({ ...current, [end]: value }));
    }
  }

  function clear() {
    setDraft({ low: "", high: "" });
    markApplied({});
    onChange({});
  }

  return (
    <FilterPopover
      label="Price"
      summary={priceSummary(minPrice, maxPrice)}
      icon={rupeeIcon}
      canClear={canClear}
      onClear={clear}
    >
      <div className="grid grid-cols-2 gap-3">
        <TextField
          label="Lowest price"
          inputMode="decimal"
          autoComplete="off"
          leading="₹"
          placeholder="0"
          value={draft.low}
          onChange={(event) => edit("low", event.target.value)}
        />
        <TextField
          label="Highest price"
          inputMode="decimal"
          autoComplete="off"
          leading="₹"
          placeholder="Any"
          value={draft.high}
          onChange={(event) => edit("high", event.target.value)}
          error={outOfOrder ? "Choose a highest price at or above the lowest." : undefined}
        />
      </div>
    </FilterPopover>
  );
}
