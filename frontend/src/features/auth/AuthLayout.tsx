import type { ReactNode } from "react";
import { Wordmark } from "../../components/Wordmark";

/** The four categories, each on its own ticket stock: the colour code used throughout the app. */
const CATEGORIES = [
  { name: "Concerts", stock: "bg-stock-concert" },
  { name: "Conferences", stock: "bg-stock-conference" },
  { name: "Sports", stock: "bg-stock-sports" },
  { name: "Theatre", stock: "bg-stock-theatre" },
] as const;

/** Sign-in and registration: a poster of what's on beside the form. */
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh grid-rows-[auto_1fr] lg:grid-cols-12 lg:grid-rows-1">
      <div className="flex flex-col px-6 pt-6 pb-10 sm:px-10 lg:col-span-7 lg:px-16 lg:py-12">
        <Wordmark />
        <div className="mt-8 sm:mt-10 lg:my-auto lg:py-16">
          <ul aria-label="Event categories" className="flex flex-col">
            {CATEGORIES.map(({ name, stock }, index) => (
              <li key={name} className="relative w-fit">
                <span
                  aria-hidden="true"
                  className={`absolute -inset-x-2 top-[46%] bottom-[6%] origin-left animate-stock-in ${stock}`}
                  style={{ animationDelay: `${150 + index * 110}ms` }}
                />
                <span className="relative type-poster text-2xl sm:text-4xl xl:text-5xl">{name}</span>
              </li>
            ))}
          </ul>
          <p className="mt-6 max-w-md text-base text-ink-soft sm:mt-8 sm:text-lg">
            Find upcoming events, see how many seats are left, and book in a few clicks.
          </p>
        </div>
      </div>
      <main className="flex items-start bg-mist px-6 py-10 sm:px-10 sm:py-12 lg:col-span-5 lg:items-center lg:px-16">
        <div className="mx-auto w-full max-w-sm">{children}</div>
      </main>
    </div>
  );
}
