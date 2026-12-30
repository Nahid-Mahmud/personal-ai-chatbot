"use client";

import { ChatHeader } from "@/components/chat/ChatHeader";
import Sidebar from "@/components/layout/Sidebar";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { useAppSelector } from "@/redux/hooks";
import type React from "react";
import { createContext, useContext, useState } from "react";

interface AppShellContextValue {
  openMobileMenu: () => void;
  closeMobileMenu: () => void;
}

const AppShellContext = createContext<AppShellContextValue | null>(null);

export function useAppShell() {
  return useContext(AppShellContext);
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const isSidebarCollapsed = useAppSelector((state) => state.layout.isSidebarCollapsed);

  const value: AppShellContextValue = {
    openMobileMenu: () => setMobileOpen(true),
    closeMobileMenu: () => setMobileOpen(false),
  };

  return (
    <AppShellContext.Provider value={value}>
      <div className="fixed inset-0 flex overflow-hidden bg-background text-foreground">
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetContent side="left" className="w-64 border-r border-border bg-card p-0">
            <SheetTitle className="sr-only">Workspace navigation</SheetTitle>
            <Sidebar onNavigate={() => setMobileOpen(false)} />
          </SheetContent>
        </Sheet>

        <aside
          id="app-sidebar"
          className={cn(
            "hidden w-64 shrink-0 border-r border-border bg-card",
            !isSidebarCollapsed && "lg:flex"
          )}
        >
          <Sidebar />
        </aside>

        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <ChatHeader />
          <main className="flex min-h-0 flex-1 flex-col overflow-hidden">{children}</main>
        </div>
      </div>
    </AppShellContext.Provider>
  );
}
