import type { Category } from "../api/types";

export const CATEGORIES: readonly Category[] = ["CONCERT", "CONFERENCE", "SPORTS", "THEATRE"];

export const CATEGORY_LABELS: Record<Category, string> = {
  CONCERT: "Concert",
  CONFERENCE: "Conference",
  SPORTS: "Sports",
  THEATRE: "Theatre",
};

/** Each category is printed on its own ticket stock (see the tokens in index.css). */
export const CATEGORY_STOCK: Record<Category, string> = {
  CONCERT: "bg-stock-concert",
  CONFERENCE: "bg-stock-conference",
  SPORTS: "bg-stock-sports",
  THEATRE: "bg-stock-theatre",
};

/** For filters, where a category stands for many events. */
export const CATEGORY_PLURALS: Record<Category, string> = {
  CONCERT: "Concerts",
  CONFERENCE: "Conferences",
  SPORTS: "Sports",
  THEATRE: "Theatre",
};
