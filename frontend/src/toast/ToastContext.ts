import { createContext, useContext } from "react";

/** Briefly confirms something that just happened, in the words of the action: "Booking cancelled". */
export type ShowToast = (title: string) => void;

export const ToastContext = createContext<ShowToast | null>(null);

/** Shows toasts. Only works below <ToastProvider>. */
export function useToast(): ShowToast {
  const toast = useContext(ToastContext);
  if (!toast) {
    throw new Error("useToast must be used inside <ToastProvider>");
  }
  return toast;
}
