import { useState } from "react";
import { TextField, type TextFieldProps } from "./TextField";

/** A password input with a toggle that shows what was typed. */
export function PasswordField(props: Omit<TextFieldProps, "type" | "trailing">) {
  const [visible, setVisible] = useState(false);

  return (
    <TextField
      {...props}
      type={visible ? "text" : "password"}
      trailing={
        <button
          type="button"
          aria-label={visible ? "Hide password" : "Show password"}
          onClick={() => setVisible((shown) => !shown)}
          className="h-8 rounded-[7px] px-2.5 text-sm font-semibold text-ink-soft transition-colors hover:bg-mist hover:text-ink"
        >
          {visible ? "Hide" : "Show"}
        </button>
      }
    />
  );
}
