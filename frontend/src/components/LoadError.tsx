import { messageFor } from "../api/errorMessages";
import { Button } from "./Button";
import { Spinner } from "./Spinner";

interface LoadErrorProps {
  /** What could not be loaded, e.g. "The events couldn’t be loaded." */
  title: string;
  error: unknown;
  onRetry: () => void;
  retrying: boolean;
}

/** Data that failed to load: what happened, why, and a way to try again. */
export function LoadError({ title, error, onRetry, retrying }: LoadErrorProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-2 rounded-panel border border-signal/35 bg-signal/5 px-6 py-8 sm:px-10"
    >
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="text-ink-soft">{messageFor(error)}</p>
      <Button variant="secondary" onClick={onRetry} disabled={retrying} className="mt-3">
        {retrying ? (
          <>
            <Spinner /> Trying again…
          </>
        ) : (
          "Try again"
        )}
      </Button>
    </div>
  );
}
