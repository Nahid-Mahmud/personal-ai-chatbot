import RegisterForm from "@/components/auth/RegisterForm";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Create account — AIO Chat",
  description: "Create an AIO Chat account.",
};

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="h-[460px] w-full max-w-[420px] rounded-xl border border-border bg-card p-6 sm:p-8" />
      }
    >
      <RegisterForm />
    </Suspense>
  );
}
