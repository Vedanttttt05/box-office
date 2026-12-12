import { Link, type LinkProps } from "react-router";

/** An in-app link set inside running text. */
export function TextLink({ className = "", ...props }: LinkProps) {
  return (
    <Link
      className={`font-semibold text-ink underline decoration-edge underline-offset-4 transition-colors hover:decoration-ink ${className}`}
      {...props}
    />
  );
}
