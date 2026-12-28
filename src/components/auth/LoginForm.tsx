"use client";

import AuthShell from "@/components/auth/AuthShell";
import GoogleSignInButton, { isGoogleAuthConfigured } from "@/components/auth/GoogleSignInButton";
import PasswordField from "@/components/auth/PasswordField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getSafeNextPath } from "@/lib/authRedirect";
import { getErrorMessage } from "@/redux/errors";
import {
  useGetMeQuery,
  useGoogleLoginMutation,
  useLoginMutation,
} from "@/redux/features/auth/auth.api";
import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

type LoginFieldErrors = {
  email?: string;
  password?: string;
};

export default function LoginForm() {
  const searchParams = useSearchParams();
  const rawNext = searchParams.get("next");
  const nextPath = getSafeNextPath(rawNext);
  const registerHref = rawNext ? `/register?next=${encodeURIComponent(nextPath)}` : "/register";

  const { data: currentUser } = useGetMeQuery();
  const [login, { isLoading: isLoggingIn }] = useLoginMutation();
  const [googleLogin, { isLoading: isGoogleLoggingIn }] = useGoogleLoginMutation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<LoginFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  const isBusy = isLoggingIn || isGoogleLoggingIn;

  useEffect(() => {
    if (currentUser) {
      window.location.replace(nextPath);
    }
  }, [currentUser, nextPath]);

  const validate = (): LoginFieldErrors => {
    const errors: LoginFieldErrors = {};
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      errors.email = "Email is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = "Enter a valid email address.";
    }
    if (!password) {
      errors.password = "Password is required.";
    }
    return errors;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    try {
      await login({ email: email.trim(), password }).unwrap();
      window.location.replace(nextPath);
    } catch (error) {
      setFormError(getErrorMessage(error, "Unable to sign in. Check your email and password."));
    }
  };

  const handleGoogleCredential = async (idToken: string) => {
    setFormError(null);
    try {
      await googleLogin({ id_token: idToken }).unwrap();
      window.location.replace(nextPath);
    } catch (error) {
      setFormError(getErrorMessage(error, "Unable to sign in with Google."));
    }
  };

  return (
    <AuthShell
      eyebrow="Account Access"
      title="Sign in"
      description="Sign in to continue to your AIO Chat workspace."
      footer={
        <>
          New to AIO Chat?{" "}
          <Link href={registerHref} className="font-medium text-foreground hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError && (
          <div
            role="alert"
            className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2.5 text-sm text-destructive"
          >
            {formError}
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="login-email">Email</Label>
          <Input
            id="login-email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              if (fieldErrors.email) {
                setFieldErrors((prev) => ({ ...prev, email: undefined }));
              }
            }}
            disabled={isBusy}
            required
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? "login-email-error" : undefined}
            className="h-10"
          />
          {fieldErrors.email && (
            <p id="login-email-error" role="alert" className="text-xs text-destructive">
              {fieldErrors.email}
            </p>
          )}
        </div>

        <PasswordField
          id="login-password"
          name="password"
          label="Password"
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            if (fieldErrors.password) {
              setFieldErrors((prev) => ({ ...prev, password: undefined }));
            }
          }}
          autoComplete="current-password"
          placeholder="Enter your password"
          error={fieldErrors.password}
          disabled={isBusy}
          required
        />

        <Button
          type="submit"
          disabled={isBusy}
          className="h-10 w-full rounded-lg bg-accent-brand text-accent-brand-foreground transition-transform hover:bg-accent-brand/90 active:scale-[0.98]"
        >
          {isLoggingIn ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Signing in...
            </>
          ) : (
            "Sign in"
          )}
        </Button>

        {isGoogleAuthConfigured && (
          <>
            <div className="relative py-1">
              <div className="absolute inset-0 flex items-center" aria-hidden="true">
                <span className="w-full border-t border-border" />
              </div>
              <div className="relative flex justify-center">
                <span className="bg-card px-2 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                  or
                </span>
              </div>
            </div>
            <GoogleSignInButton
              text="continue_with"
              disabled={isBusy}
              onCredential={handleGoogleCredential}
            />
          </>
        )}
      </form>
    </AuthShell>
  );
}
