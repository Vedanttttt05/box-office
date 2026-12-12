import { useMutation } from "@tanstack/react-query";
import type { FormEvent } from "react";
import { useNavigate } from "react-router";
import { z } from "zod";
import { login } from "../../api/auth";
import { messageFor } from "../../api/errorMessages";
import { useAuth } from "../../auth/AuthContext";
import { Button } from "../../components/Button";
import { FormAlert } from "../../components/FormAlert";
import { PasswordField } from "../../components/PasswordField";
import { Spinner } from "../../components/Spinner";
import { TextField } from "../../components/TextField";
import { TextLink } from "../../components/TextLink";
import { fieldErrorsOf, useFormState } from "../../lib/forms";
import { AuthLayout } from "./AuthLayout";

/** Like the backend's loginSchema: only presence is checked; a wrong value fails as bad credentials. */
const signInSchema = z.object({
  email: z.string().trim().min(1, "Enter your email"),
  password: z.string().min(1, "Enter your password"),
});

export function SignInPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const form = useFormState({ email: "", password: "" });

  const signInRequest = useMutation({
    mutationFn: login,
    onSuccess: (result) => {
      signIn(result);
      navigate("/events", { replace: true });
    },
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = signInSchema.safeParse(form.values);
    if (!parsed.success) {
      form.setErrors(fieldErrorsOf(parsed.error));
      return;
    }
    signInRequest.mutate(parsed.data);
  }

  return (
    <AuthLayout>
      <h1 className="type-poster text-3xl">Sign in</h1>
      <p className="mt-2 text-ink-soft">Use the email and password you registered with.</p>

      <form noValidate onSubmit={handleSubmit} className="mt-8 flex flex-col gap-5">
        {signInRequest.isError && <FormAlert>{messageFor(signInRequest.error)}</FormAlert>}
        <TextField
          label="Email"
          type="email"
          inputMode="email"
          autoComplete="email"
          spellCheck={false}
          aria-required
          {...form.field("email")}
        />
        <PasswordField label="Password" autoComplete="current-password" aria-required {...form.field("password")} />
        <Button type="submit" size="lg" disabled={signInRequest.isPending} className="mt-2">
          {signInRequest.isPending ? (
            <>
              <Spinner /> Signing in…
            </>
          ) : (
            "Sign in"
          )}
        </Button>
      </form>

      <p className="mt-8 text-sm text-ink-soft">
        New to Box Office? <TextLink to="/register">Create account</TextLink>
      </p>
    </AuthLayout>
  );
}
