"use client";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { getErrorMessage } from "@/redux/errors";
import { useUpdateContextMutation, type ChatContext } from "@/redux/features/context/context.api";
import { Loader2 } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "react-toastify";

const MAX_TITLE_LENGTH = 200;
const MAX_CONTENT_LENGTH = 10000;

interface EditContextModalProps {
  isOpen: boolean;
  onClose: () => void;
  context: Pick<ChatContext, "id" | "title" | "content">;
}

export function EditContextModal({ isOpen, onClose, context }: EditContextModalProps) {
  const [title, setTitle] = useState(context.title);
  const [content, setContent] = useState(context.content);
  const [error, setError] = useState<string | null>(null);

  const [updateContext, { isLoading }] = useUpdateContextMutation();

  const resetForm = () => {
    setTitle(context.title);
    setContent(context.content);
    setError(null);
  };

  const handleClose = () => {
    if (isLoading) return;
    resetForm();
    onClose();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedTitle = title.trim();
    const trimmedContent = content.trim();

    if (!trimmedTitle) {
      setError("Title is required.");
      return;
    }
    if (trimmedTitle.length > MAX_TITLE_LENGTH) {
      setError(`Title must be ${MAX_TITLE_LENGTH} characters or fewer.`);
      return;
    }

    if (!trimmedContent) {
      setError("Context content is required.");
      return;
    }
    if (trimmedContent.length > MAX_CONTENT_LENGTH) {
      setError(`Context content must be ${MAX_CONTENT_LENGTH} characters or fewer.`);
      return;
    }

    if (trimmedTitle === context.title && trimmedContent === context.content) {
      onClose();
      return;
    }

    try {
      await updateContext({
        id: context.id,
        title: trimmedTitle,
        content: trimmedContent,
      }).unwrap();
      toast.success("Context updated successfully!");
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, "Failed to update context. Please try again."));
    }
  };

  useEffect(() => {
    if (isOpen) {
      setTitle(context.title);
      setContent(context.content);
      setError(null);
    }
  }, [context.title, context.content, isOpen]);

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="rounded-xl border-border bg-card sm:max-w-[520px]">
        <form onSubmit={handleSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold">Edit Context</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-1">
            {error && (
              <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {error}
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor={`edit-title-${context.id}`}>Title</Label>
              <Input
                id={`edit-title-${context.id}`}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={MAX_TITLE_LENGTH}
                disabled={isLoading}
                placeholder="Enter a descriptive title"
                className="w-full rounded-lg"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor={`edit-content-${context.id}`}>System Instructions</Label>
              <Textarea
                id={`edit-content-${context.id}`}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                maxLength={MAX_CONTENT_LENGTH}
                disabled={isLoading}
                placeholder="Enter the context instructions..."
                className="min-h-[150px] max-h-[300px] w-full rounded-lg"
              />
              <p className="text-xs text-muted-foreground">
                Changes apply immediately to future messages using this context.
              </p>
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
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
              {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
              Update Context
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
