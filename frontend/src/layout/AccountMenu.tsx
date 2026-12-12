import { DropdownMenu } from "radix-ui";
import { useAuth } from "../auth/AuthContext";

/** "Ada Lovelace" → "AL"; a single name gives one letter. */
function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/);
  const letters = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return letters.map((word) => word.charAt(0).toUpperCase()).join("");
}

/** Who is signed in, and the way to sign out. */
export function AccountMenu() {
  const { user, signOut } = useAuth();
  if (!user) {
    return null;
  }

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          className="group flex items-center gap-2.5 rounded-full py-1 pr-1 pl-1 transition-colors hover:bg-mist data-[state=open]:bg-mist sm:pr-3"
        >
          <span
            aria-hidden="true"
            className="grid size-8 place-items-center rounded-full bg-ink text-sm font-semibold tracking-wide text-paper"
          >
            {initialsOf(user.name)}
          </span>
          <span className="sr-only sm:not-sr-only sm:text-sm sm:font-semibold">{user.name}</span>
          <svg
            aria-hidden="true"
            viewBox="0 0 16 16"
            className="hidden size-4 fill-none stroke-ink-soft transition-transform group-data-[state=open]:rotate-180 sm:block"
          >
            <path d="m4 6 4 4 4-4" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="z-50 min-w-64 origin-(--radix-dropdown-menu-content-transform-origin) rounded-panel border border-rule bg-paper p-1.5 shadow-float data-[state=open]:animate-pop-in"
        >
          <div className="px-3 pt-2.5 pb-3">
            <p className="font-semibold">{user.name}</p>
            <p className="text-sm text-ink-soft">{user.email}</p>
            {user.role === "ADMIN" && <p className="mt-2 text-sm font-semibold text-ink-soft">Administrator</p>}
          </div>
          <DropdownMenu.Separator className="mx-1.5 mb-1.5 h-px bg-rule" />
          <DropdownMenu.Item
            onSelect={signOut}
            className="flex cursor-pointer items-center rounded-[10px] px-3 py-2.5 text-sm font-semibold outline-none select-none data-highlighted:bg-mist"
          >
            Sign out
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
