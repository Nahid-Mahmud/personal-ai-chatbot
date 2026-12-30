import LoginForm from "@/components/auth/LoginForm";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Sign in — AIO Chat",
  description: "Sign in to your AIO Chat account.",
};

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="h-[380px] w-full max-w-[420px] rounded-xl border border-border bg-card p-6 sm:p-8" />
      }
    >
      <LoginForm />
    </Suspense>
  );
}
