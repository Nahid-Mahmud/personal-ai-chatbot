"use client";

import FeatureFlagsTab from "@/components/admin/FeatureFlagsTab";
import UsersTab from "@/components/admin/UsersTab";
import { Button } from "@/components/ui/button";
import { useGetMeQuery } from "@/redux/features/auth/auth.api";
import { Flag, ShieldAlert, Users } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

type AdminTab = "users" | "flags";

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState<AdminTab>("users");
  const { data: currentUser, isLoading } = useGetMeQuery();

  if (isLoading) {
    return (
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-6xl space-y-4 px-4 py-6 sm:px-6 md:py-8" aria-busy="true">
          <div className="h-9 w-40 animate-pulse rounded-lg bg-card/60 motion-reduce:animate-none" />
          <div className="h-64 animate-pulse rounded-xl border border-border bg-card/60 motion-reduce:animate-none" />
        </div>
      </div>
    );
  }

  if (currentUser?.role !== "admin") {
    return (
      <div className="flex min-h-0 flex-1 items-center justify-center p-4">
        <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 text-center">
          <ShieldAlert className="mx-auto h-8 w-8 text-destructive" strokeWidth={1.75} />
          <h1 className="mt-3 text-lg font-semibold text-foreground">Access denied</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            You need administrator permissions to view this page.
          </p>
          <Button asChild className="mt-5 h-9 rounded-lg px-4 text-sm font-medium">
            <Link href="/chat">Back to chat</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 md:py-8">
        <div className="flex flex-col justify-between gap-4 border-b border-border pb-6 sm:flex-row sm:items-end">
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">Admin</h1>
            <p className="text-sm text-muted-foreground">
              Manage user access and global feature flags.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Admin sections"
            className="inline-flex rounded-lg border border-border bg-card p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "users"}
              onClick={() => setActiveTab("users")}
              className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md px-3 text-sm font-medium transition-colors ${
                activeTab === "users"
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Users className="h-3.5 w-3.5" strokeWidth={1.75} />
              Users
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "flags"}
              onClick={() => setActiveTab("flags")}
              className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md px-3 text-sm font-medium transition-colors ${
                activeTab === "flags"
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Flag className="h-3.5 w-3.5" strokeWidth={1.75} />
              Feature Flags
            </button>
          </div>
        </div>

        <div className="mt-6">
          {activeTab === "users" ? (
            <UsersTab currentUserId={currentUser.id} />
          ) : (
            <FeatureFlagsTab />
          )}
        </div>
      </div>
    </div>
  );
}
