import { Toast } from "radix-ui";
import { useCallback, useRef, useState, type ReactNode } from "react";
import { ToastContext } from "./ToastContext";

interface ToastItem {
  id: number;
  title: string;
  open: boolean;
}

/**
 * Shows toasts for everything below it, stacked in the bottom corner. Each closes
 * by itself after a few seconds (paused while pointed at or focused), when
 * dismissed, or when swiped away; F8 moves focus to them.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const lastId = useRef(0);

  const show = useCallback((title: string) => {
    lastId.current += 1;
    const toast = { id: lastId.current, title, open: true };
    // Toasts closed before this one have finished leaving by now, so they can go.
    setToasts((current) => [...current.filter((item) => item.open), toast]);
  }, []);

  const close = (id: number) =>
    setToasts((current) => current.map((item) => (item.id === id ? { ...item, open: false } : item)));

  return (
    <ToastContext value={show}>
      <Toast.Provider duration={5000} swipeDirection="right">
        {children}
        {toasts.map((toast) => (
          <Toast.Root
            key={toast.id}
            open={toast.open}
            onOpenChange={(open) => {
              if (!open) {
                close(toast.id);
              }
            }}
            className="pointer-events-auto flex items-center gap-3 rounded-panel bg-ink py-2.5 pr-2.5 pl-4 text-paper shadow-float data-[state=closed]:animate-toast-out data-[state=open]:animate-toast-in data-[swipe=cancel]:translate-x-0 data-[swipe=cancel]:transition-transform data-[swipe=end]:animate-toast-swipe-out data-[swipe=move]:translate-x-(--radix-toast-swipe-move-x)"
          >
            <svg aria-hidden="true" viewBox="0 0 20 20" className="size-5 shrink-0">
              <circle cx="10" cy="10" r="9" className="fill-paper" />
              <path
                d="m6.25 10.25 2.5 2.5 5-5.25"
                fill="none"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="stroke-ink"
              />
            </svg>
            <Toast.Title className="min-w-0 flex-1 font-semibold">{toast.title}</Toast.Title>
            <Toast.Close
              aria-label="Dismiss"
              className="grid size-9 shrink-0 place-items-center rounded-control text-paper/70 transition-colors hover:bg-paper/12 hover:text-paper focus-visible:outline-paper"
            >
              <svg aria-hidden="true" viewBox="0 0 20 20" className="size-4">
                <path d="m5 5 10 10M15 5 5 15" strokeWidth="2" strokeLinecap="round" className="stroke-current" />
              </svg>
            </Toast.Close>
          </Toast.Root>
        ))}
        <Toast.Viewport className="pointer-events-none fixed right-0 bottom-0 z-50 m-0 flex w-full list-none flex-col gap-3 p-4 outline-none sm:w-96 sm:p-6" />
      </Toast.Provider>
    </ToastContext>
  );
}
