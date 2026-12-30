import { BrandMark } from "@/components/home/HomePageHeader";
import ThemeChange from "@/components/shared/ThemeChange";
import Link from "next/link";
import type React from "react";

export default function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <header className="flex h-14 items-center justify-between border-b border-border px-4 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2.5 font-display font-semibold tracking-tight text-foreground"
        >
          <BrandMark />
          <span className="text-base">AIO Chat</span>
        </Link>
        <ThemeChange />
      </header>
      <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6">
        {children}
      </main>
    </div>
  );
}
