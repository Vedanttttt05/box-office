import { useEffect, useId, useState, type Ref } from "react";

/** How long typing must pause before the search runs. */
const SEARCH_DELAY_MS = 300;

const ICONS = {
  search: (
    <>
      <circle cx="9" cy="9" r="5.75" />
      <path d="m13.5 13.5 3.75 3.75" />
    </>
  ),
  venue: (
    <>
      <path d="M10 17.5s5.5-4.75 5.5-9.25a5.5 5.5 0 0 0-11 0c0 4.5 5.5 9.25 5.5 9.25Z" />
      <circle cx="10" cy="8.25" r="2" />
    </>
  ),
};

interface SearchFieldProps {
  label: string;
  placeholder: string;
  icon: keyof typeof ICONS;
  /** The search in effect (from the address). */
  value: string;
  /** Called with the new search once typing pauses. */
  onSearch: (value: string) => void;
  /** A key shown as a hint, e.g. "/" when that key focuses this field. */
  shortcut?: string;
  inputRef?: Ref<HTMLInputElement>;
}

/** A search box that runs its search shortly after typing pauses, not on every key. */
export function SearchField({ label, placeholder, icon, value, onSearch, shortcut, inputRef }: SearchFieldProps) {
  const id = useId();
  const [draft, setDraft] = useState(value);

  // Follow the search in effect when it changes from elsewhere, e.g. "Clear filters" or Back.
  const [applied, setApplied] = useState(value);
  if (value !== applied) {
    setApplied(value);
    setDraft(value);
  }

  useEffect(() => {
    if (draft.trim() === value) {
      return;
    }
    const timer = setTimeout(() => onSearch(draft.trim()), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [draft, value, onSearch]);

  return (
    <div className="group relative">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <svg
        aria-hidden="true"
        viewBox="0 0 20 20"
        className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 fill-none stroke-ink-soft"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {ICONS[icon]}
      </svg>
      <input
        ref={inputRef}
        id={id}
        type="search"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        placeholder={placeholder}
        autoComplete="off"
        spellCheck={false}
        className="peer h-12 w-full rounded-control border border-edge bg-paper pr-12 pl-12 text-base text-ink transition-colors placeholder:text-ink-soft hover:border-ink-soft focus-visible:border-ink focus-visible:outline-offset-1"
      />
      {shortcut && (
        <kbd
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-3.5 hidden h-6 min-w-6 -translate-y-1/2 place-items-center rounded-[6px] border border-rule px-1.5 font-sans text-sm text-ink-soft peer-placeholder-shown:sm:grid peer-focus:hidden"
        >
          {shortcut}
        </kbd>
      )}
    </div>
  );
}
