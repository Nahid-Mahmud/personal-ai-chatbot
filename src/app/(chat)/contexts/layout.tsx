import AppShell from "@/components/layout/AppShell";
import type React from "react";

export default function ContextsLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <AppShell>{children}</AppShell>;
}
