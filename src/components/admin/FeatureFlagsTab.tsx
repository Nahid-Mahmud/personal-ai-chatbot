"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { getErrorMessage } from "@/redux/errors";
import {
  type FeatureFlag,
  useCreateFlagMutation,
  useDeleteFlagMutation,
  useGetAdminFlagsQuery,
  useUpdateFlagMutation,
} from "@/redux/features/admin/admin.api";
import { Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
import { type FormEvent, useState } from "react";
import { toast } from "react-toastify";

export default function FeatureFlagsTab() {
  const { data: flags = [], isLoading, isError, error, refetch } = useGetAdminFlagsQuery();
  const [createFlag, { isLoading: isCreating }] = useCreateFlagMutation();
  const [updateFlag, { isLoading: isUpdating }] = useUpdateFlagMutation();
  const [deleteFlag, { isLoading: isDeleting }] = useDeleteFlagMutation();

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingFlag, setEditingFlag] = useState<FeatureFlag | null>(null);
  const [deletingFlag, setDeletingFlag] = useState<FeatureFlag | null>(null);

  const [key, setKey] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [enabled, setEnabled] = useState(false);

  const resetForm = () => {
    setKey("");
    setName("");
    setDescription("");
    setEnabled(false);
  };

  const openEdit = (flag: FeatureFlag) => {
    setEditingFlag(flag);
    setName(flag.name);
    setDescription(flag.description ?? "");
    setEnabled(flag.enabled);
  };

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await createFlag({
        key: key.trim().toLowerCase(),
        name: name.trim(),
        description: description.trim() || null,
        enabled,
      }).unwrap();
      toast.success("Feature flag created");
      setIsCreateOpen(false);
      resetForm();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to create feature flag."));
    }
  };

  const handleUpdate = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingFlag) return;
    try {
      await updateFlag({
        id: editingFlag.id,
        name: name.trim(),
        description: description.trim() || null,
        enabled,
      }).unwrap();
      toast.success("Feature flag updated");
      setEditingFlag(null);
      resetForm();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to update feature flag."));
    }
  };

  const handleToggle = async (flag: FeatureFlag) => {
    try {
      await updateFlag({ id: flag.id, enabled: !flag.enabled }).unwrap();
      toast.success(`${flag.key} ${flag.enabled ? "disabled" : "enabled"}`);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to toggle feature flag."));
    }
  };

  const handleDelete = async () => {
    if (!deletingFlag) return;
    try {
      await deleteFlag(deletingFlag.id).unwrap();
      toast.success(`Deleted ${deletingFlag.key}`);
      setDeletingFlag(null);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to delete feature flag."));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="rounded-md bg-muted px-2 py-0.5 font-mono text-xs text-muted-foreground">
          {flags.length} {flags.length === 1 ? "flag" : "flags"}
        </span>
        <Button
          type="button"
          onClick={() => {
            resetForm();
            setIsCreateOpen(true);
          }}
          className="h-9 cursor-pointer rounded-lg bg-accent-brand px-4 text-sm font-medium text-accent-brand-foreground hover:opacity-90 active:scale-[0.98]"
        >
          <Plus className="h-4 w-4" strokeWidth={2} />
          New Flag
        </Button>
      </div>

      {isLoading && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2" aria-busy="true">
          {[0, 1].map((item) => (
            <div key={item} className="h-32 animate-pulse rounded-xl border border-border bg-card/60 motion-reduce:animate-none" />
          ))}
        </div>
      )}

      {isError && (
        <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-center">
          <p className="text-sm font-medium text-destructive">
            {getErrorMessage(error, "Failed to load feature flags.")}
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

      {!isLoading && !isError && flags.length === 0 && (
        <div className="rounded-xl border border-dashed border-border bg-card/50 p-6 text-center">
          <p className="text-sm font-medium text-foreground">No feature flags yet</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Create a boolean flag to gate application features globally.
          </p>
        </div>
      )}

      {!isLoading && !isError && flags.length > 0 && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {flags.map((flag) => (
            <div
              key={flag.id}
              className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-card p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <p className="truncate text-sm font-semibold text-foreground">{flag.name}</p>
                  <p className="font-mono text-xs text-muted-foreground">{flag.key}</p>
                  {flag.description && (
                    <p className="pt-1 text-xs text-muted-foreground">{flag.description}</p>
                  )}
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={flag.enabled}
                  aria-label={`Toggle ${flag.name}`}
                  disabled={isUpdating}
                  onClick={() => handleToggle(flag)}
                  className={`relative h-6 w-11 shrink-0 cursor-pointer rounded-full border border-border transition-colors disabled:opacity-60 ${
                    flag.enabled ? "bg-accent-brand" : "bg-muted"
                  }`}
                >
                  <span
                    className={`block h-4 w-4 rounded-full bg-background transition-transform ${
                      flag.enabled ? "translate-x-5.5" : "translate-x-0.5"
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between border-t border-border pt-3">
                <span className="font-mono text-[11px] text-muted-foreground">
                  Updated {new Date(flag.updated_at).toLocaleDateString()}
                </span>
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => openEdit(flag)}
                    aria-label={`Edit ${flag.name}`}
                    className="h-7 cursor-pointer rounded-md px-2 text-xs text-muted-foreground hover:text-foreground"
                  >
                    <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setDeletingFlag(flag)}
                    aria-label={`Delete ${flag.name}`}
                    className="h-7 cursor-pointer rounded-md px-2 text-xs text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New Feature Flag</DialogTitle>
            <DialogDescription>
              Keys use lowercase letters, digits, hyphens, or underscores (2–64 chars).
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="flag-key">Key</Label>
              <Input
                id="flag-key"
                value={key}
                onChange={(e) => setKey(e.target.value)}
                placeholder="new_chat_ui"
                required
                className="font-mono"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="flag-name">Name</Label>
              <Input
                id="flag-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="New Chat UI"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="flag-description">Description</Label>
              <Textarea
                id="flag-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Optional notes on what this flag controls."
                rows={3}
              />
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-sm text-foreground">
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
                className="h-4 w-4 rounded border-border"
              />
              Enabled by default
            </label>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsCreateOpen(false)}
                className="cursor-pointer rounded-lg"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isCreating}
                className="cursor-pointer rounded-lg bg-accent-brand text-accent-brand-foreground hover:opacity-90"
              >
                Create Flag
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={editingFlag !== null} onOpenChange={(open) => !open && setEditingFlag(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Feature Flag</DialogTitle>
            <DialogDescription className="font-mono text-xs">{editingFlag?.key}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleUpdate} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="edit-flag-name">Name</Label>
              <Input
                id="edit-flag-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-flag-description">Description</Label>
              <Textarea
                id="edit-flag-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
              />
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-sm text-foreground">
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
                className="h-4 w-4 rounded border-border"
              />
              Enabled
            </label>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingFlag(null)}
                className="cursor-pointer rounded-lg"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isUpdating}
                className="cursor-pointer rounded-lg bg-accent-brand text-accent-brand-foreground hover:opacity-90"
              >
                Save Changes
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={deletingFlag !== null} onOpenChange={(open) => !open && setDeletingFlag(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Feature Flag</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete <span className="font-mono">{deletingFlag?.key}</span>?
              This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeletingFlag(null)}
              className="cursor-pointer rounded-lg"
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={isDeleting}
              onClick={handleDelete}
              className="cursor-pointer rounded-lg"
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
