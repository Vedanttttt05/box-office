import { useId } from "react";
import type { Category } from "../../api/types";
import { CATEGORIES, CATEGORY_PLURALS, CATEGORY_STOCK } from "../../lib/categories";

interface CategoryFilterProps {
  /** The chosen category; undefined means all of them. */
  value?: Category;
  onChange: (category: Category | undefined) => void;
}

const OPTIONS: { value?: Category; label: string }[] = [
  { label: "All" },
  ...CATEGORIES.map((category) => ({ value: category, label: CATEGORY_PLURALS[category] })),
];

/** One category at a time, as chips. Native radios underneath, so arrow keys move between them. */
export function CategoryFilter({ value, onChange }: CategoryFilterProps) {
  const groupLabelId = useId();
  const radioName = useId();

  return (
    <div role="radiogroup" aria-labelledby={groupLabelId} className="flex flex-wrap gap-2">
      <span id={groupLabelId} className="sr-only">
        Category
      </span>
      {OPTIONS.map((option) => {
        const checked = option.value === value;
        return (
          <label
            key={option.label}
            className={`inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border px-4 font-semibold transition-colors select-none has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink ${
              checked ? "border-ink bg-ink text-paper" : "border-edge bg-paper text-ink hover:border-ink"
            }`}
          >
            <input
              type="radio"
              name={radioName}
              checked={checked}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            {option.value && (
              <span aria-hidden="true" className={`size-2.5 rounded-full ${CATEGORY_STOCK[option.value]}`} />
            )}
            {option.label}
          </label>
        );
      })}
    </div>
  );
}
