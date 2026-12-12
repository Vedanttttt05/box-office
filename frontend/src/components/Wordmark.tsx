/** The Box Office ticket mark followed by the name. */
export function Wordmark() {
  return (
    <span className="inline-flex items-center gap-2.5 text-ink">
      <svg aria-hidden="true" viewBox="3 7 26 18" className="h-5 w-auto">
        <path
          className="fill-ink"
          d="M3 8a1 1 0 0 1 1-1h24a1 1 0 0 1 1 1v4.5a3.5 3.5 0 0 0 0 7V24a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-4.5a3.5 3.5 0 0 0 0-7z"
        />
        <path
          className="stroke-stock-concert"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeDasharray="0.1 3"
          d="M21.5 10v12"
        />
      </svg>
      <span className="type-poster text-xl leading-none">Box Office</span>
    </span>
  );
}
