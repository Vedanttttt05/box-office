import { useEffect } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router";
import { useAuth } from "../auth/AuthContext";
import { Wordmark } from "../components/Wordmark";
import { AccountMenu } from "./AccountMenu";

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `relative inline-flex h-12 items-center font-semibold transition-colors sm:h-16 ${
    isActive
      ? "text-ink after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:rounded-full after:bg-ink"
      : "text-ink-soft hover:text-ink"
  }`;

/** The frame around every signed-in screen: a header with navigation and the account menu. */
export function AppShell() {
  const { user } = useAuth();
  const { pathname } = useLocation();

  // A new page starts at its top, wherever the last one was scrolled to.
  useEffect(() => {
    document.documentElement.scrollTop = 0;
  }, [pathname]);

  return (
    <div className="min-h-dvh">
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-control focus:bg-ink focus:px-4 focus:py-2.5 focus:font-semibold focus:text-paper"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-30 border-b border-rule bg-paper/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-300 flex-wrap items-center gap-x-10 px-6">
          <Link to="/events" className="flex h-16 items-center rounded-[6px]">
            <Wordmark />
          </Link>
          <nav
            aria-label="Main"
            className="order-last -mx-6 flex w-[calc(100%+3rem)] gap-7 overflow-x-auto border-t border-rule px-6 sm:order-none sm:mx-0 sm:w-auto sm:gap-8 sm:border-0 sm:px-0"
          >
            <NavLink to="/events" className={navLinkClass}>
              What’s on
            </NavLink>
            <NavLink to="/tickets" className={navLinkClass}>
              My tickets
            </NavLink>
            {user?.role === "ADMIN" && (
              <NavLink to="/admin" className={navLinkClass}>
                Admin
              </NavLink>
            )}
          </nav>
          <div className="ml-auto flex h-16 items-center">
            <AccountMenu />
          </div>
        </div>
      </header>
      <main id="content" tabIndex={-1} className="outline-none">
        <Outlet />
      </main>
    </div>
  );
}
