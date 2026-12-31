"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getErrorMessage } from "@/redux/errors";
import {
  type AdminUser,
  type UserRole,
  useGetAdminUsersQuery,
  useUpdateAdminUserMutation,
} from "@/redux/features/admin/admin.api";
import { ChevronLeft, ChevronRight, RefreshCw, Search } from "lucide-react";
import { useState } from "react";
import { toast } from "react-toastify";

const PAGE_SIZE = 20;

interface UsersTabProps {
  currentUserId: string;
}

export default function UsersTab({ currentUserId }: UsersTabProps) {
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | UserRole>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [page, setPage] = useState(1);

  const { data, isLoading, isFetching, isError, error, refetch } = useGetAdminUsersQuery({
    search: search.trim() || undefined,
    role: roleFilter === "all" ? undefined : roleFilter,
    is_active: statusFilter === "all" ? undefined : statusFilter === "active",
    page,
    page_size: PAGE_SIZE,
  });

  const [updateUser, { isLoading: isUpdating }] = useUpdateAdminUserMutation();

  const users = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const handleRoleChange = async (user: AdminUser, role: UserRole) => {
    if (user.role === role) return;
    try {
      await updateUser({ id: user.id, role }).unwrap();
      toast.success(`Updated role for ${user.email}`);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to update user role."));
    }
  };

  const handleToggleActive = async (user: AdminUser) => {
    try {
      await updateUser({ id: user.id, is_active: !user.is_active }).unwrap();
      toast.success(
        user.is_active ? `Deactivated ${user.email}` : `Reactivated ${user.email}`
      );
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to update user status."));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            strokeWidth={1.75}
          />
          <Input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by email or name..."
            aria-label="Search users"
            className="h-9 rounded-lg pl-9"
          />
        </div>

        <select
          aria-label="Filter by role"
          value={roleFilter}
          onChange={(e) => {
            setRoleFilter(e.target.value as "all" | UserRole);
            setPage(1);
          }}
          className="h-9 rounded-lg border border-border bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="all">All roles</option>
          <option value="user">User</option>
          <option value="admin">Admin</option>
        </select>

        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as "all" | "active" | "inactive");
            setPage(1);
          }}
          className="h-9 rounded-lg border border-border bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="all">All statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      {isLoading && (
        <div className="h-64 animate-pulse rounded-xl border border-border bg-card/60 motion-reduce:animate-none" aria-busy="true" />
      )}

      {isError && (
        <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-center">
          <p className="text-sm font-medium text-destructive">
            {getErrorMessage(error, "Failed to load users.")}
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            className="cursor-pointer rounded-lg"
          >
            <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.75} />
            Retry
          </Button>
        </div>
      )}

      {!isLoading && !isError && users.length === 0 && (
        <div className="rounded-xl border border-dashed border-border bg-card/50 p-6 text-center">
          <p className="text-sm font-medium text-foreground">No users found</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Try adjusting your search or filter criteria.
          </p>
        </div>
      )}

      {!isLoading && !isError && users.length > 0 && (
        <>
          <div className="overflow-x-auto rounded-xl border border-border bg-card">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b border-border bg-muted/40 text-xs font-medium text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {users.map((user) => {
                  const isSelf = user.id === currentUserId;
                  return (
                    <tr key={user.id} className="transition-colors hover:bg-muted/20">
                      <td className="px-4 py-3">
                        <p className="font-medium text-foreground">
                          {user.full_name || user.email}
                          {isSelf && (
                            <span className="ml-2 text-xs font-normal text-muted-foreground">
                              (you)
                            </span>
                          )}
                        </p>
                        {user.full_name && (
                          <p className="font-mono text-xs text-muted-foreground">{user.email}</p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <select
                          aria-label={`Role for ${user.email}`}
                          value={user.role}
                          disabled={isSelf || isUpdating}
                          title={isSelf ? "You cannot remove your own admin role" : undefined}
                          onChange={(e) => handleRoleChange(user, e.target.value as UserRole)}
                          className="h-8 rounded-md border border-border bg-background px-2 text-xs font-medium text-foreground disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          <option value="user">user</option>
                          <option value="admin">admin</option>
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={user.is_active ? "secondary" : "outline"}>
                          {user.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                        {new Date(user.created_at).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          type="button"
                          variant={user.is_active ? "outline" : "default"}
                          size="sm"
                          disabled={isSelf || isUpdating}
                          title={isSelf ? "You cannot deactivate your own account" : undefined}
                          onClick={() => handleToggleActive(user)}
                          className="h-8 cursor-pointer rounded-md px-3 text-xs"
                        >
                          {user.is_active ? "Deactivate" : "Activate"}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>
              {total} {total === 1 ? "user" : "users"}
              {isFetching ? " · Updating..." : ""}
            </span>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="h-8 cursor-pointer rounded-md px-2.5 text-xs"
              >
                <ChevronLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
                Prev
              </Button>
              <span className="font-mono">
                {page} / {totalPages}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="h-8 cursor-pointer rounded-md px-2.5 text-xs"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.75} />
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
