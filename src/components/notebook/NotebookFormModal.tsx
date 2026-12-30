"use client";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getErrorMessage } from "@/redux/errors";
import { useCreateNotebookMutation, useUpdateNotebookMutation } from "@/redux/features/notebook/notebook.api";
import type { Notebook } from "@/types/notebook";
import { Loader2 } from "lucide-react";
import { useEffect, useId, useState, type FormEvent } from "react";

const MAX_TITLE_LENGTH = 200;

interface NotebookFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** The notebook to rename. Leave out to create a new one. */
  notebook?: Notebook;
  onCreated?: (notebook: Notebook) => void;
}

export function NotebookFormModal({ isOpen, onClose, notebook, onCreated }: NotebookFormModalProps) {
  const inputId = useId();
  const errorId = useId();
  const savedTitle = notebook?.title ?? "";
  const [title, setTitle] = useState(savedTitle);
  const [error, setError] = useState<string | null>(null);

  const [createNotebook, { isLoading: isCreating }] = useCreateNotebookMutation();
  const [updateNotebook, { isLoading: isUpdating }] = useUpdateNotebookMutation();
  const isLoading = isCreating || isUpdating;

  useEffect(() => {
    if (isOpen) {
      setTitle(savedTitle);
      setError(null);
    }
  }, [isOpen, savedTitle]);

  const handleOpenChange = (open: boolean) => {
    if (!open && !isLoading) onClose();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError("Title is required.");
      return;
    }
    if (trimmedTitle === savedTitle) {
      onClose();
      return;
    }

    try {
      if (notebook) {
        await updateNotebook({ id: notebook.id, title: trimmedTitle }).unwrap();
        onClose();
      } else {
        const created = await createNotebook({ title: trimmedTitle }).unwrap();
        onClose();
        onCreated?.(created);
      }
    } catch (err) {
      setError(
        getErrorMessage(err, `Failed to ${notebook ? "rename" : "create"} notebook. Please try again.`)
      );
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="rounded-xl border-border bg-card sm:max-w-md" aria-describedby={undefined}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold">
              {notebook ? "Rename Notebook" : "New Notebook"}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-2">
            <Label htmlFor={inputId}>Title</Label>
            <Input
              id={inputId}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={MAX_TITLE_LENGTH}
              readOnly={isLoading}
              placeholder="e.g., React talks"
              aria-invalid={Boolean(error)}
              aria-describedby={error ? errorId : undefined}
              className="w-full rounded-lg"
            />
            {error && (
              <p id={errorId} role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isLoading}
              className="cursor-pointer rounded-lg"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isLoading}
              className="cursor-pointer rounded-lg bg-accent-brand text-accent-brand-foreground hover:opacity-90"
            >
              {isLoading && <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" />}
              {notebook ? "Rename" : "Create"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
