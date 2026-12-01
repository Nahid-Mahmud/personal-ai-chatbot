"use client";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { editContext } from "@/redux/features/chatContextSlice";
import { RootState } from "@/redux/store";
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";

interface EditContextModalProps {
  isOpen: boolean;
  onClose: () => void;
  contextId: string | null;
}

export function EditContextModal({ isOpen, onClose, contextId }: EditContextModalProps) {
  const allContexts = useSelector((state: RootState) => state?.context?.contexts);
  const context = allContexts?.find(
    (ctx: { id: string; title: string; content: string }) => ctx?.id === contextId
  );

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [error, setError] = useState<string | null>(null);

  const dispatch = useDispatch();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim()) {
      setError("Title is required.");
      return;
    }

    if (!content.trim()) {
      setError("Context content is required.");
      return;
    }

    dispatch(editContext({ id: context?.id, title: title.trim(), content: content.trim() }));
    toast.success("Context updated successfully!");

    resetForm();
    onClose();
  };

  const resetForm = () => {
    setTitle("");
    setContent("");
    setError(null);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  useEffect(() => {
    if (context) {
      setTitle(context.title);
      setContent(context.content);
    }
  }, [context, isOpen]);

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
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
              <Label htmlFor="edit-title">Title</Label>
              <Input
                id="edit-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter a descriptive title"
                className="w-full rounded-lg"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-content">System Instructions</Label>
              <Textarea
                id="edit-content"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Enter the context instructions..."
                className="min-h-[150px] max-h-[300px] w-full rounded-lg"
              />
              <p className="text-xs text-muted-foreground">
                Changes apply immediately to future messages using this context.
              </p>
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={handleClose} className="cursor-pointer rounded-lg">
              Cancel
            </Button>
            <Button
              type="submit"
              className="cursor-pointer rounded-lg bg-accent-brand text-accent-brand-foreground hover:opacity-90"
            >
              Update Context
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
