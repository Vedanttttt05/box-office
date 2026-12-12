import { useMutation } from "@tanstack/react-query";
import type { FormEvent } from "react";
import { useNavigate } from "react-router";
import { z } from "zod";
import { register } from "../../api/auth";
import { ApiError } from "../../api/client";
import { messageFor } from "../../api/errorMessages";
import { useAuth } from "../../auth/AuthContext";
import { Button } from "../../components/Button";
import { FormAlert } from "../../components/FormAlert";
import { PasswordField } from "../../components/PasswordField";
import { Spinner } from "../../components/Spinner";
import { TextField } from "../../components/TextField";
import { TextLink } from "../../components/TextLink";
import { useFormState } from "../../lib/forms";
import { AuthLayout } from "./AuthLayout";

/** Same as MIN_PASSWORD_LENGTH in backend/src/validation/authSchemas.ts. */
const MIN_PASSWORD_LENGTH = 8;

/** The backend's registerSchema rules, with messages that say how to fix each field. */
const registerSchema = z.object({
  name: z.string().trim().min(1, "Enter your name"),
  email: z
    .string()
    .trim()
    .min(1, "Enter your email")
    .pipe(z.email({ error: "Enter a valid email address, like name@example.com" })),
  password: z.string().min(MIN_PASSWORD_LENGTH, `Use at least ${MIN_PASSWORD_LENGTH} characters`),
});

export function RegisterPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const form = useFormState({ name: "", email: "", password: "" });

  const registerRequest = useMutation({
    mutationFn: register,
    onSuccess: (result) => {
      signIn(result);
      navigate("/events", { replace: true });
    },
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const registration = form.validate(registerSchema, event.currentTarget);
    if (registration) {
      registerRequest.mutate(registration);
    }
  }

  const emailTaken = registerRequest.error instanceof ApiError && registerRequest.error.code === "EMAIL_TAKEN";

  return (
    <AuthLayout>
      <h1 className="type-poster text-3xl">Create account</h1>
      <p className="mt-2 text-ink-soft">You’ll be signed in as soon as it’s created.</p>

      <form noValidate onSubmit={handleSubmit} className="mt-8 flex flex-col gap-5">
        {registerRequest.isError && (
          <FormAlert>
            {emailTaken ? (
              <>
                An account already uses this email. <TextLink to="/">Sign in instead</TextLink>
              </>
            ) : (
              messageFor(registerRequest.error)
            )}
          </FormAlert>
        )}
        <TextField label="Name" autoComplete="name" aria-required {...form.field("name")} />
        <TextField
          label="Email"
          type="email"
          inputMode="email"
          autoComplete="email"
          spellCheck={false}
          aria-required
          {...form.field("email")}
        />
        <PasswordField
          label="Password"
          autoComplete="new-password"
          hint={`At least ${MIN_PASSWORD_LENGTH} characters`}
          aria-required
          {...form.field("password")}
        />
        <Button type="submit" size="lg" disabled={registerRequest.isPending} className="mt-2">
          {registerRequest.isPending ? (
            <>
              <Spinner /> Creating account…
            </>
          ) : (
            "Create account"
          )}
        </Button>
      </form>

      <p className="mt-8 text-sm text-ink-soft">
        Already have an account? <TextLink to="/">Sign in</TextLink>
      </p>
    </AuthLayout>
  );
}
