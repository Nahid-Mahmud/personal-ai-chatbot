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
  useRegisterMutation,
} from "@/redux/features/auth/auth.api";
import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

type RegisterFieldErrors = {
  fullName?: string;
  email?: string;
  password?: string;
};

export default function RegisterForm() {
  const searchParams = useSearchParams();
  const rawNext = searchParams.get("next");
  const nextPath = getSafeNextPath(rawNext);
  const loginHref = rawNext ? `/login?next=${encodeURIComponent(nextPath)}` : "/login";

  const { data: currentUser } = useGetMeQuery();
  const [register, { isLoading: isRegistering }] = useRegisterMutation();
  const [googleLogin, { isLoading: isGoogleLoggingIn }] = useGoogleLoginMutation();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<RegisterFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  const isBusy = isRegistering || isGoogleLoggingIn;

  useEffect(() => {
    if (currentUser) {
      window.location.replace(nextPath);
    }
  }, [currentUser, nextPath]);

  const validate = (): RegisterFieldErrors => {
    const errors: RegisterFieldErrors = {};
    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();

    if (trimmedName.length > 200) {
      errors.fullName = "Name must be 200 characters or fewer.";
    }
    if (!trimmedEmail) {
      errors.email = "Email is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = "Enter a valid email address.";
    }
    if (!password) {
      errors.password = "Password is required.";
    } else if (password.length < 8) {
      errors.password = "Password must be at least 8 characters.";
    } else if (password.length > 128) {
      errors.password = "Password must be 128 characters or fewer.";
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
      await register({
        email: email.trim(),
        password,
        full_name: fullName.trim() || null,
      }).unwrap();
      window.location.replace(nextPath);
    } catch (error) {
      setFormError(getErrorMessage(error, "Unable to create account. Please try again."));
    }
  };

  const handleGoogleCredential = async (idToken: string) => {
    setFormError(null);
    try {
      await googleLogin({ id_token: idToken }).unwrap();
      window.location.replace(nextPath);
    } catch (error) {
      setFormError(getErrorMessage(error, "Unable to sign up with Google."));
    }
  };

  return (
    <AuthShell
      eyebrow="New Account"
      title="Create account"
      description="Create an AIO Chat account to sync your workspace across sessions."
      footer={
        <>
          Already have an account?{" "}
          <Link href={loginHref} className="font-medium text-foreground hover:underline">
            Sign in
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
          <Label htmlFor="register-name">
            Full name <span className="font-normal text-muted-foreground">(optional)</span>
          </Label>
          <Input
            id="register-name"
            name="fullName"
            type="text"
            autoComplete="name"
            placeholder="Alex Rivera"
            maxLength={200}
            value={fullName}
            onChange={(event) => {
              setFullName(event.target.value);
              if (fieldErrors.fullName) {
                setFieldErrors((prev) => ({ ...prev, fullName: undefined }));
              }
            }}
            disabled={isBusy}
            aria-invalid={Boolean(fieldErrors.fullName)}
            aria-describedby={fieldErrors.fullName ? "register-name-error" : undefined}
            className="h-10"
          />
          {fieldErrors.fullName && (
            <p id="register-name-error" role="alert" className="text-xs text-destructive">
              {fieldErrors.fullName}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="register-email">Email</Label>
          <Input
            id="register-email"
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
            aria-describedby={fieldErrors.email ? "register-email-error" : undefined}
            className="h-10"
          />
          {fieldErrors.email && (
            <p id="register-email-error" role="alert" className="text-xs text-destructive">
              {fieldErrors.email}
            </p>
          )}
        </div>

        <PasswordField
          id="register-password"
          name="password"
          label="Password"
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            if (fieldErrors.password) {
              setFieldErrors((prev) => ({ ...prev, password: undefined }));
            }
          }}
          autoComplete="new-password"
          placeholder="Create a password"
          hint="At least 8 characters."
          error={fieldErrors.password}
          disabled={isBusy}
          required
        />

        <Button
          type="submit"
          disabled={isBusy}
          className="h-10 w-full rounded-lg bg-accent-brand text-accent-brand-foreground transition-transform hover:bg-accent-brand/90 active:scale-[0.98]"
        >
          {isRegistering ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Creating account...
            </>
          ) : (
            "Create account"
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
              text="signup_with"
              disabled={isBusy}
              onCredential={handleGoogleCredential}
            />
          </>
        )}
      </form>
    </AuthShell>
  );
}
