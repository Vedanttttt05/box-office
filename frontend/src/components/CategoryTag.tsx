import type { Category } from "../api/types";
import { CATEGORY_LABELS, CATEGORY_STOCK } from "../lib/categories";

/** The category's name on its own ticket-stock colour. */
export function CategoryTag({ category }: { category: Category }) {
  return (
    <span
      className={`inline-flex h-6 items-center rounded-full px-2.5 text-sm font-semibold whitespace-nowrap ${CATEGORY_STOCK[category]}`}
    >
      {CATEGORY_LABELS[category]}
    </span>
  );
}
