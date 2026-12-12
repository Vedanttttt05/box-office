import { useState } from "react";

/**
 * An editable copy of a value kept elsewhere, such as a filter in the page's
 * address. The draft follows the value when it changes from outside ("Clear
 * filters", Back) but not when the change is one the draft applied itself
 * (`markApplied`). React Router renders navigations as transitions, so that
 * change can arrive renders after the edit that made it, when the draft may
 * already hold more, like a space after a word or an out-of-order end.
 */
export function useDraft<Value, Draft>(
  value: Value,
  toDraft: (value: Value) => Draft,
  same: (a: Value, b: Value) => boolean = Object.is,
) {
  const [draft, setDraft] = useState(() => toDraft(value));
  // The value at the last render, and the value the draft last agreed with.
  const [seen, setSeen] = useState(value);
  const [synced, setSynced] = useState(value);

  if (!same(value, seen)) {
    setSeen(value);
    if (!same(value, synced)) {
      setSynced(value);
      setDraft(toDraft(value));
    }
  }

  return { draft, setDraft, markApplied: setSynced };
}
